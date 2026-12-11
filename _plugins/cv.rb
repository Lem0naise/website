require "open3"

module Jekyll
  class CvGenerator < Generator
    def generate(site)
      parser = site.in_source_dir("js", "cv-parser.js")
      source = site.in_source_dir("portfolio", "IndigoNolan-CV-Full.tex")
      html, error, status = Open3.capture3("node", parser, stdin_data: File.read(source))
      raise "Could not render CV: #{error}" unless status.success? && !html.empty?

      site.data["rendered_cv"] = html
    end
  end
end
