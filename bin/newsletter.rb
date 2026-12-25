#!/usr/bin/env ruby
# frozen_string_literal: true

# Announce indigo.spot blog posts to Buttondown subscribers via the API.
#
# Usage (from the repo root):
#   bin/newsletter draft _posts/2026-12-25-headandheart2.md
#   bin/newsletter send  _posts/2026-12-25-headandheart2.md
#   bin/newsletter from-push <before-sha> <after-sha>   # used by GitHub Actions
#   bin/newsletter from-commit <rev>                   # optional local hook
#
# The API key is read from BUTTONDOWN_API_KEY, or from
# ~/.config/buttondown/indigo.key if the env var is not set.
#
# By default an email is created in Buttondown, not sent to subscribers.
# "send" creates the draft and publishes it. Existing sent emails are never
# resent: matching is by slug/canonical URL, so retries are safe.
#
# Front matter overrides (all optional):
#   newsletter_subject: custom email subject (defaults to title)
#   newsletter_slug:    custom Buttondown slug (defaults to permalink basename)
#   newsletter: false   skip this post

require "cgi"
require "date"
require "json"
require "kramdown"
require "net/http"
require "open3"
require "optparse"
require "time"
require "uri"
require "yaml"

ROOT = File.expand_path("..", __dir__)
API_BASE = "https://api.buttondown.com/v1"
KEY_FILE = File.expand_path("~/.config/buttondown/indigo.key")

class ApiError < StandardError; end

def site_url
  @site_url ||= begin
    config = YAML.safe_load_file(File.join(ROOT, "_config.yml")) || {}
    (config["url"] || "https://indigo.spot").to_s.sub(%r{/+\z}, "")
  rescue StandardError
    "https://indigo.spot"
  end
end

def api_key
  @api_key ||= begin
    key = ENV["BUTTONDOWN_API_KEY"].to_s.strip
    key = File.read(KEY_FILE).strip if key.empty? && File.file?(KEY_FILE)
    abort <<~MSG if key.empty?
      No Buttondown API key found.
      Set BUTTONDOWN_API_KEY or write the key to #{KEY_FILE}.
    MSG
    key
  end
end

def api(method, path, body = nil)
  uri = URI.parse("#{API_BASE}/#{path}")
  http = Net::HTTP.new(uri.host, uri.port)
  http.use_ssl = uri.scheme == "https"
  http.open_timeout = 15
  http.read_timeout = 60

  request_class = { get: Net::HTTP::Get, post: Net::HTTP::Post, patch: Net::HTTP::Patch }.fetch(method)
  request = request_class.new(uri)
  request["Authorization"] = "Token #{api_key}"
  request["Accept"] = "application/json"
  request["User-Agent"] = "indigo.spot-newsletter"
  if body
    request["Content-Type"] = "application/json"
    request.body = JSON.generate(body)
  end

  response = http.request(request)
  parsed = begin
    response.body.to_s.empty? ? {} : JSON.parse(response.body)
  rescue JSON::ParserError
    response.body
  end

  return parsed if response.is_a?(Net::HTTPSuccess)

  detail = parsed.is_a?(Hash) ? (parsed["detail"] || parsed["code"] || parsed) : parsed
  raise ApiError, "#{method.to_s.upcase} #{path} -> HTTP #{response.code}: #{detail}"
end

def say(message)
  puts message
end

def resolve_post_path(argument)
  direct = [
    argument,
    File.join("_posts", argument),
    File.join("_posts", "#{argument}.md")
  ].map { |candidate| File.expand_path(candidate, ROOT) }

  path = direct.find { |candidate| File.file?(candidate) }
  if path.nil?
    matches = Dir.glob(File.join(ROOT, "_posts", "*#{argument}*")).select { |p| File.file?(p) }
    if matches.length == 1
      path = matches.first
    elsif matches.length > 1
      abort "Multiple posts match #{argument.inspect}:\n  #{matches.map { |m| m.delete_prefix("#{ROOT}/") }.join("\n  ")}"
    end
  end

  abort "Post not found: #{argument}" if path.nil?

  posts_dir = File.join(ROOT, "_posts") + File::SEPARATOR
  abort "Refusing to announce a file outside _posts/: #{argument}" unless path.start_with?(posts_dir)

  path
end

def load_post(path)
  raw = File.read(path)
  match = raw.match(/\A---\s*\r?\n(.*?)\r?\n---\s*\r?\n(.*)\z/m)
  abort "Missing YAML front matter in #{path}" unless match

  front = YAML.safe_load(match[1], permitted_classes: [Date, Time, DateTime], aliases: true) || {}
  markdown = match[2].to_s

  title = front["title"].to_s.strip
  abort "Post has no title: #{path}" if title.empty?

  permalink = front["permalink"].to_s.strip
  if permalink.empty?
    basename = File.basename(path, File.extname(path)).sub(/\A\d{4}-\d{2}-\d{2}-/, "")
    date = front["date"]
    date = Time.parse(date.to_s) unless date.respond_to?(:strftime)
    permalink = "/blog/#{date.strftime("%Y/%m/%d")}/#{basename}.html"
  end
  permalink = "/#{permalink}" unless permalink.start_with?("/")
  canonical_url = "#{site_url}#{permalink}"

  slug = front["newsletter_slug"].to_s.strip
  if slug.empty?
    slug = permalink.split("/").reject(&:empty?).last.to_s.sub(/\.html\z/, "")
    slug = "post" if slug.empty?
  end

  date = front["date"]
  date = Time.parse(date.to_s) unless date.respond_to?(:strftime)
  date_text = date ? date.strftime("%-d %B %Y") : nil

  description = front["excerpt"].to_s.strip
  if description.empty?
    description = markdown
      .gsub(/!\[[^\]]*\]\([^)]*\)/, " ")
      .gsub(/\[([^\]]+)\]\([^)]*\)/, '\1')
      .gsub(/<[^>]+>/, " ")
      .gsub(/[#>*_`~\[\]()-]/, " ")
      .gsub(/\s+/, " ")
      .strip
    description = description[0, 200].to_s
  end

  image = front["image"].to_s.strip
  unless image.empty? || image.match?(%r{\Ahttps?://}i)
    image = image.start_with?("//") ? "https:#{image}" : "#{site_url}/#{image.sub(%r{\A/}, "")}"
  end

  author = front["author"].to_s.strip
  author = "Indigo Nolan" if author.empty?

  subject = front["newsletter_subject"].to_s.strip
  subject = title if subject.empty?

  {
    path: path,
    title: title,
    subject: subject,
    slug: slug,
    canonical_url: canonical_url,
    description: description,
    image: image,
    author: author,
    date_text: date_text,
    date_time: date,
    published: front.key?("published") ? front["published"] : true,
    newsletter: front.key?("newsletter") ? front["newsletter"] : true,
    markdown: markdown
  }
end

def announceable?(post)
  return false if post[:published] == false
  return false if post[:newsletter] == false

  true
end

def absolute_url(url)
  value = url.to_s.strip
  return value if value.empty? || value.start_with?("#")
  return value if value.match?(/\A[a-z][a-z0-9+.-]*:/i)
  return "https:#{value}" if value.start_with?("//")

  URI.join("#{site_url}/", value).to_s
rescue URI::InvalidURIError
  value
end

# Inline styles keep the email readable in clients that ignore embedded CSS.
STYLES = {
  "a" => "color:#7e4c6f;text-decoration:underline;",
  "p" => "margin:0 0 18px;",
  "h2" => "margin:36px 0 14px;font-family:'Courier New',Courier,monospace;font-size:24px;line-height:1.25;font-weight:700;letter-spacing:-0.01em;color:#7e4c6f;",
  "h3" => "margin:28px 0 12px;font-family:'Courier New',Courier,monospace;font-size:20px;line-height:1.3;font-weight:700;color:#7e4c6f;",
  "ul" => "margin:0 0 18px;padding-left:24px;",
  "ol" => "margin:0 0 18px;padding-left:24px;",
  "li" => "margin:0 0 8px;",
  "blockquote" => "margin:20px 0;padding:4px 0 4px 18px;border-left:2px solid #dcd0d4;color:#63575b;",
  "hr" => "border:0;border-top:1px solid #dcd0d4;margin:32px 0;",
  "img" => "display:block;max-width:100%;width:100%;height:auto;margin:16px auto 8px;border-radius:4px;",
  "pre" => "margin:0 0 18px;padding:14px 16px;background:#f5eef0;border:1px solid #e3d6dc;border-radius:4px;overflow-x:auto;font-size:14px;line-height:1.5;",
  "code" => "font-family:'Courier New',Courier,monospace;font-size:0.9em;background:#f5eef0;padding:1px 4px;border-radius:3px;"
}.freeze

CAPTION_STYLE = "margin:8px 0 24px;font-size:14px;line-height:1.45;color:#63575b;text-align:center;"

def render_content(post)
  html = Kramdown::Document.new(
    post[:markdown],
    input: "GFM",
    hard_wrap: false,
    auto_ids: true,
    smart_quotes: "lsquo,rsquo,ldquo,rdquo"
  ).to_html.strip

  html.gsub!(/\b(href|src)="([^"]*)"/) do
    attribute = Regexp.last_match(1)
    value = CGI.unescapeHTML(Regexp.last_match(2))
    %(#{attribute}="#{CGI.escapeHTML(absolute_url(value))}")
  end

  # Caption paragraphs are Jekyll's `{:.caption}` pattern.
  html.gsub!(%r{<p class="caption">}, %(<p class="caption" style="#{CAPTION_STYLE}">))

  html.gsub!(/<(a|p|h2|h3|ul|ol|li|blockquote|hr|img|pre|code)(\b[^>]*?)(\s*\/?)>/i) do
    tag = Regexp.last_match(1)
    attributes = Regexp.last_match(2)
    closing = Regexp.last_match(3)
    match = Regexp.last_match(0)
    style = STYLES[tag.downcase]
    next match if style.nil? || attributes.match?(/\bstyle=/)

    closing.empty? ? "<#{tag}#{attributes} style=\"#{style}\">" : "<#{tag}#{attributes} style=\"#{style}\"#{closing}>"
  end

  html
end

def render_email(post)
  content = render_content(post)
  byline_parts = [post[:author], post[:date_text]].compact.reject(&:empty?)
  byline = byline_parts.join(" · ")
  link_text = post[:canonical_url].sub(%r{\Ahttps?://}i, "")

  <<~HTML
    <!-- buttondown-editor-mode: fancy -->
    <div style="font-family:Georgia,'Times New Roman',serif;font-size:18px;line-height:1.7;color:#2a2426;">
      <p style="margin:0 0 8px;font-family:'Courier New',Courier,monospace;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#7e4c6f;">#{CGI.escapeHTML(byline)}</p>
      <h1 style="margin:0 0 28px;font-family:'Courier New',Courier,monospace;font-size:30px;line-height:1.2;font-weight:700;color:#2a2426;">#{CGI.escapeHTML(post[:title])}</h1>
      #{content}
      <hr style="border:0;border-top:1px solid #dcd0d4;margin:36px 0 18px;">
      <p style="margin:0;font-size:15px;line-height:1.6;color:#63575b;">Read this post on the site: <a href="#{CGI.escapeHTML(post[:canonical_url])}" style="color:#7e4c6f;text-decoration:underline;">#{CGI.escapeHTML(link_text)}</a></p>
    </div>
  HTML
end

def email_payload(post)
  payload = {
    "subject" => post[:subject],
    "slug" => post[:slug],
    "canonical_url" => post[:canonical_url],
    "description" => post[:description],
    "body" => post[:html],
    "status" => "draft"
  }
  payload["image"] = post[:image] unless post[:image].to_s.empty?
  payload
end

def find_email(slug)
  result = api(:get, "emails?slug=#{URI.encode_www_form_component(slug)}")
  (result["results"] || []).find { |email| email["slug"] == slug }
end

def print_summary(post)
  say "Post:    #{post[:title]}"
  say "Slug:    #{post[:slug]}"
  say "URL:     #{post[:canonical_url]}"
  say "Subject: #{post[:subject]}"
end

def prepare_post(argument)
  post = load_post(resolve_post_path(argument))
  post[:html] = render_email(post)
  post
end

def announce_post(argument, mode:, dry_run: false, preview: nil)
  post = prepare_post(argument)
  print_summary(post)

  if preview
    File.write(preview, post[:html])
    say "Preview written to #{preview}"
  end

  if dry_run
    action = mode == "send" ? "send to subscribers" : "create/update a draft"
    say "Dry run: would #{action} (no API request made)."
    return :dry_run
  end

  existing = find_email(post[:slug])
  if existing
    existing_url = existing["canonical_url"].to_s
    unless existing_url.empty? || existing_url == post[:canonical_url]
      abort "Slug #{post[:slug]} already belongs to another email (#{existing_url}). Set newsletter_slug in #{post[:path]}."
    end

    status = existing["status"].to_s
    id = existing["id"].to_s

    if mode == "draft"
      if status == "draft"
        api(:patch, "emails/#{id}", email_payload(post))
        say "Updated existing draft #{id} (status: draft)."
      else
        say "Email already exists with status #{status} (#{id}); leaving it untouched."
      end
      return :updated
    end

    if status == "draft"
      api(:patch, "emails/#{id}", email_payload(post))
      sent = api(:post, "emails/#{id}/publish", {})
      say "Published draft #{id} (status: #{sent["status"] || "unknown"})."
      return :sent
    end

    if %w[about_to_send in_flight sent].include?(status)
      say "Already #{status} (#{id}); skipping to avoid a duplicate."
      return :already_sent
    end

    say "Email already exists with status #{status} (#{id}); leaving it untouched."
    return :skipped
  end

  created = api(:post, "emails", email_payload(post))
  id = created["id"].to_s

  if mode == "send"
    sent = api(:post, "emails/#{id}/publish", {})
    say "Sent #{id} (status: #{sent["status"] || "unknown"})."
    :sent
  else
    say "Created draft #{id} (status: #{created["status"] || "draft"})."
    :drafted
  end
end

def added_posts_from_git(*arguments)
  out, err, status = Open3.capture3("git", "-C", ROOT, *arguments)
  abort "git failed: #{err.strip}" unless status.success?

  out.lines.map(&:strip).select do |file|
    file.start_with?("_posts/") && file.match?(/\.(?:md|markdown)\z/i)
  end
end

def announce_added_posts(posts, dry_run: false)
  if posts.empty?
    say "No newly added posts to announce."
    return
  end

  results = posts.map do |relative_path|
    full_path = File.join(ROOT, relative_path)
    unless File.file?(full_path)
      say "Skipping #{relative_path} (not present in working tree)."
      next :skipped
    end

    post = load_post(full_path)
    unless announceable?(post)
      say "Skipping #{relative_path} (published/newsletter is false)."
      next :skipped
    end
    if post[:date_time].respond_to?(:to_time) && post[:date_time].to_time > Time.now + 300
      say "Skipping #{relative_path} (dated in the future; use workflow_dispatch to send it manually once published)."
      next :skipped
    end

    begin
      announce_post(relative_path, mode: "send", dry_run: dry_run)
    rescue ApiError => e
      warn "Failed to announce #{relative_path}: #{e.message}"
      :failed
    end
  end

  exit 1 if results.include?(:failed)
end

def announce_from_push(before_sha, after_sha, dry_run: false)
  if before_sha.to_s.empty? || before_sha.match?(/\A0+\z/)
    say "No previous commit SHA (new branch or initial push); not announcing older posts."
    return
  end

  posts = added_posts_from_git("diff", "--name-only", "--diff-filter=A", "#{before_sha}..#{after_sha}", "--", "_posts")
  announce_added_posts(posts, dry_run: dry_run)
end

def announce_from_commit(rev, dry_run: false)
  posts = added_posts_from_git("diff-tree", "--no-commit-id", "--name-only", "-r", "--diff-filter=A", "--root", rev, "--", "_posts")
  announce_added_posts(posts, dry_run: dry_run)
end

def usage(parser)
  <<~USAGE
    #{parser.banner}

    Commands:
      draft POST             Create or update a Buttondown draft for POST
      send POST              Create/update the draft and send it to subscribers
      from-push BEFORE AFTER Send emails for newly added _posts files (used in CI)
      from-commit REV        Send emails for _posts files added in REV (for a git hook)

    POST may be a path or a unique filename fragment (e.g. headandheart2).

    Options:
  USAGE
end

if $PROGRAM_NAME == __FILE__
  options = { dry_run: false, preview: nil }
  parser = OptionParser.new do |opts|
    opts.banner = "Announce indigo.spot blog posts via Buttondown"
    opts.on("--dry-run", "Show what would happen without calling Buttondown") { options[:dry_run] = true }
    opts.on("--preview FILE", "Write the email HTML to FILE") { |file| options[:preview] = file }
    opts.on("-h", "--help", "Show this help") do
      puts usage(opts)
      exit
    end
  end
  parser.parse!(ARGV)

  command = ARGV.shift
  if command.nil?
    warn usage(parser)
    exit 1
  end

  begin
    case command
    when "draft", "send"
      argument = ARGV.shift
      abort "Usage: bin/newsletter #{command} POST" if argument.nil?
      announce_post(argument, mode: command, dry_run: options[:dry_run], preview: options[:preview])
    when "from-push"
      before_sha, after_sha = ARGV.shift(2)
      abort "Usage: bin/newsletter from-push BEFORE AFTER" unless after_sha
      announce_from_push(before_sha, after_sha, dry_run: options[:dry_run])
    when "from-commit"
      rev = ARGV.shift || "HEAD"
      announce_from_commit(rev, dry_run: options[:dry_run])
    else
      abort "Unknown command: #{command}\n\n#{usage(parser)}"
    end
  rescue ApiError => e
    abort "Buttondown API error: #{e.message}"
  end
end
