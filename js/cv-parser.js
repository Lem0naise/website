class CVParser {
    parse(latex) {
        const source = this._stripComments(latex);
        const bodyMatch = source.match(/\\begin\{document\}([\s\S]*?)\\end\{document\}/);
        const body = bodyMatch ? bodyMatch[1] : source;
        const sections = this._extractSections(body);
        const skills = this._parseSkills(sections['Technical Skills'] || '');
        const education = this._parseEducation(sections['Education'] || '');
        const roles = this._parseExperience(sections['Experience'] || '', skills);
        const projects = this._parseProjects(sections['Projects'] || '', skills);

        return this._render({ education, skills, roles, projects });
    }

    /* ── LaTeX helpers ── */

    _stripComments(latex) {
        return latex.split('\n').map(line => line.replace(/(^|[^\\])%.*$/, '$1')).join('\n');
    }

    _extractSections(body) {
        const sections = {};
        const re = /\\section\{([^{}]+)\}/g;
        const marks = [];
        let m;
        while ((m = re.exec(body)) !== null) {
            marks.push({ title: m[1].trim(), start: m.index, contentStart: m.index + m[0].length });
        }
        marks.forEach((mark, i) => {
            const end = i + 1 < marks.length ? marks[i + 1].start : body.length;
            sections[mark.title] = body.slice(mark.contentStart, end);
        });
        return sections;
    }

    _readBraced(str, index) {
        let i = index;
        while (i < str.length && /\s/.test(str[i])) i++;
        if (str[i] !== '{') return null;
        let depth = 0;
        const start = i + 1;
        for (; i < str.length; i++) {
            if (str[i] === '{') depth++;
            else if (str[i] === '}') {
                depth--;
                if (depth === 0) return { content: str.slice(start, i), end: i + 1 };
            }
        }
        return null;
    }

    _readCommandArgs(str, index, count) {
        let i = index;
        const args = [];
        for (let n = 0; n < count; n++) {
            const arg = this._readBraced(str, i);
            if (!arg) return null;
            args.push(arg.content);
            i = arg.end;
        }
        return { args, end: i };
    }

    _findCommand(str, command, argCount) {
        const re = new RegExp('\\\\' + command + '(?![A-Za-z])');
        const m = re.exec(str);
        if (!m) return null;
        const parsed = this._readCommandArgs(str, m.index + m[0].length, argCount);
        if (!parsed) return null;
        return { args: parsed.args, start: m.index, end: parsed.end };
    }

    _findAllCommands(str, command, argCount) {
        const results = [];
        const re = new RegExp('\\\\' + command + '(?![A-Za-z])', 'g');
        let m;
        while ((m = re.exec(str)) !== null) {
            const parsed = this._readCommandArgs(str, m.index + m[0].length, argCount);
            if (parsed) {
                results.push({ args: parsed.args, start: m.index, end: parsed.end });
                re.lastIndex = parsed.end;
            }
        }
        return results;
    }

    _escapeAttr(s) {
        return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    _replaceCommands(str) {
        let out = '';
        let i = 0;
        while (i < str.length) {
            if (str[i] !== '\\') {
                out += str[i++];
                continue;
            }
            const m = /^\\([A-Za-z]+)/.exec(str.slice(i));
            if (!m) {
                out += str[i++];
                continue;
            }
            const command = m[1];
            const cmdEnd = i + m[0].length;
            if (command === 'href') {
                const first = this._readBraced(str, cmdEnd);
                if (first) {
                    const second = this._readBraced(str, first.end);
                    if (second) {
                        const url = first.content.replace(/&amp;/g, '&');
                        const label = this._replaceCommands(second.content);
                        out += `<a href="${this._escapeAttr(url)}" target="_blank" rel="noopener noreferrer" class="cv-link">${label}</a>`;
                        i = second.end;
                        continue;
                    }
                }
            }
            if (command === 'textbf' || command === 'textit' || command === 'emph' || command === 'underline') {
                const arg = this._readBraced(str, cmdEnd);
                if (arg) {
                    const inner = this._replaceCommands(arg.content);
                    if (command === 'textbf') out += `<strong>${inner}</strong>`;
                    else if (command === 'textit' || command === 'emph') out += `<em>${inner}</em>`;
                    else out += inner;
                    i = arg.end;
                    continue;
                }
            }
            if (command === 'small' || command === 'vspace' || command === 'T' || command === 'item') {
                i = cmdEnd;
                const maybeArg = this._readBraced(str, i);
                if (maybeArg && command === 'vspace') i = maybeArg.end;
                continue;
            }
            i = cmdEnd;
        }
        return out;
    }

    _renderInline(raw) {
        if (!raw) return '';
        const sentinels = ['\uE000', '\uE001', '\uE002', '\uE003', '\uE004'];
        let s = String(raw);
        s = s.replace(/\\fa[A-Za-z]+\*?/g, '');
        s = s.replace(/\\&/g, sentinels[0]).replace(/\\%/g, sentinels[1]).replace(/\\_/g, sentinels[2]).replace(/\\#/g, sentinels[3]).replace(/\\\$/g, sentinels[4]);
        s = s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        s = this._replaceCommands(s);
        s = s.replace(/\$\|\$/g, '·').replace(/---/g, '—').replace(/--/g, '–');
        s = s.replace(/\\ /g, ' ').replace(/\\\\/g, ' ');
        s = s.replace(/[{}]/g, '');
        s = s.replace(/\uE000/g, '&amp;').replace(/\uE001/g, '%').replace(/\uE002/g, '_').replace(/\uE003/g, '#').replace(/\uE004/g, '$');
        return s.replace(/\s+/g, ' ').trim();
    }

    _plainText(html) {
        return String(html).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
    }

    /* ── Section parsers ── */

    _parseEducation(raw) {
        const entries = this._findAllCommands(raw, 'resumeSubheading', 4);
        const entry = entries[0];
        if (!entry) return { school: '', meta: '', dissertation: '' };
        const bullets = this._findAllCommands(raw, 'resumeItem', 1);
        return {
            school: this._renderInline(entry.args[0]),
            meta: `${this._renderInline(entry.args[2])} · ${this._renderInline(entry.args[3])}`,
            dissertation: bullets.length ? this._renderInline(bullets[0].args[0]) : ''
        };
    }

    _parseSkills(raw) {
        const itemIndex = raw.indexOf('\\item');
        if (itemIndex === -1) return [];
        const itemContent = this._readBraced(raw, itemIndex + 5);
        if (!itemContent) return [];
        const lines = itemContent.content.split(/\\\\/).map(l => l.trim()).filter(Boolean);
        const groups = [];
        const labelMap = {
            'DevOps & Tools': 'Infra & Data',
            'Spoken Languages': 'Spoken'
        };
        for (const line of lines) {
            const m = line.match(/\\textbf\{([^{}]+)\}\s*\{\s*:\s*([^{}]+)\}\s*$/);
            if (!m) continue;
            let label = this._plainText(this._renderInline(m[1]));
            label = labelMap[label] || label;
            const items = m[2].split(/\s*,\s*/).map(item => this._renderInline(item)).filter(Boolean);
            if (items.length) groups.push({ label, items });
        }
        return groups;
    }

    _parseExperience(raw, skills) {
        const entries = this._findAllCommands(raw, 'resumeSubheading', 4);
        const roles = [];
        entries.forEach((entry, i) => {
            const nextStart = i + 1 < entries.length ? entries[i + 1].start : raw.length;
            const slice = raw.slice(entry.end, nextStart);
            const bullets = this._findAllCommands(slice, 'resumeItem', 1).map(b => this._renderInline(b.args[0]));

            let orgRaw = entry.args[0];
            let roleRaw = entry.args[2];
            // Freelance entry stores the role in the org slot and the practice in the role slot.
            if (/^Freelance\b/i.test(orgRaw) && !/^Freelance\b/i.test(roleRaw)) {
                const swap = orgRaw;
                orgRaw = roleRaw;
                roleRaw = swap;
            }
            let orgUrl = '';
            const href = this._findCommand(roleRaw, 'href', 2);
            if (href) {
                orgUrl = href.args[0].replace(/&amp;/g, '&');
                roleRaw = (roleRaw.slice(0, href.start) + roleRaw.slice(href.end)).replace(/\s*[-–—]\s*$/, '').trim();
            }

            const title = this._renderInline(roleRaw);
            const org = this._renderInline(orgRaw);
            const location = this._renderInline(entry.args[3]);
            const dates = this._renderInline(entry.args[1]);
            const active = /present/i.test(this._plainText(dates));

            roles.push({
                title,
                org,
                orgUrl,
                location,
                dates,
                active,
                bullets,
                tags: this._roleTags(title, bullets, skills)
            });
        });
        return roles;
    }

    _roleTags(title, bullets, skills) {
        const t = this._plainText(title).toLowerCase();
        const overrides = [
            { match: /software engineering intern/, tags: ['Next.js', 'TypeScript', 'Kubernetes', 'AI Search'] },
            { match: /web officer/, tags: ['Docker', 'Nginx', 'Payload CMS', 'MongoDB'] },
            { match: /research assistant/, tags: ['Python', 'Sensor Hardware', 'Data Analysis'] },
            { match: /school president/, tags: ['Governance', 'Representation'] },
            { match: /ai insight programme/, tags: ['ML Analysis', 'UI/UX Prototyping'] },
            { match: /freelance photojournalist/, tags: ['Photojournalism', 'Editorial'] }
        ];
        for (const rule of overrides) {
            if (rule.match.test(t)) return rule.tags;
        }
        const text = `${this._plainText(title)} ${bullets.map(b => this._plainText(b)).join(' ')}`.toLowerCase();
        const found = [];
        skills.forEach(group => group.items.forEach(item => {
            const plain = this._plainText(item).toLowerCase();
            if (plain.length > 2 && text.includes(plain) && !found.some(f => f.toLowerCase() === plain)) found.push(this._plainText(item));
        }));
        return found.slice(0, 4);
    }

    _parseProjects(raw, skills) {
        const entries = this._findAllCommands(raw, 'resumeProjectHeading', 2);
        const projects = [];
        entries.forEach((entry, i) => {
            const nextStart = i + 1 < entries.length ? entries[i + 1].start : raw.length;
            const slice = raw.slice(entry.end, nextStart);
            const bullets = this._findAllCommands(slice, 'resumeItem', 1).map(b => this._renderInline(b.args[0]));
            const first = entry.args[0];
            const parts = first.split(/\$\|\$/);
            const nameCmd = this._findCommand(parts[0] || '', 'textbf', 1);
            const name = this._renderInline(nameCmd ? nameCmd.args[0] : parts[0]);
            const stackCmd = this._findCommand(parts[1] || '', 'emph', 1);
            const stackRaw = stackCmd ? stackCmd.args[0] : (parts[1] || '');
            const stackClean = stackRaw.replace(/\\&/g, '&').trim();
            const linkCmd = this._findCommand(entry.args[1], 'href', 2);
            let url = '';
            let label = '';
            if (linkCmd) {
                url = linkCmd.args[0].replace(/&amp;/g, '&');
                label = `${this._renderInline(linkCmd.args[1])} ↗`;
            } else if (/technical report/i.test(stackClean)) {
                label = 'Technical Report';
            }

            let tags = [];
            if (stackClean && !/technical report/i.test(stackClean)) {
                stackClean.split(',').map(s => s.trim()).filter(Boolean).forEach(tok => {
                    if (/^google cloud platform/i.test(tok)) tags.push('GCP');
                    else if (/^restful apis$/i.test(tok)) return;
                    else if (/^custom simulation engine$/i.test(tok)) tags.push('Simulation Engine');
                    else tags.push(tok);
                });
            }
            const allText = `${this._plainText(name)} ${bullets.map(b => this._plainText(b)).join(' ')}`;
            if (/headless cms/i.test(allText)) tags.push('Headless CMS');
            if (/neural[- ]network/i.test(allText)) tags.push('Neural Networks');
            if (/denial-of-wallet|web defences/i.test(allText)) tags.push('Web Security');
            tags = tags.filter((tag, idx) => tags.findIndex(t => t.toLowerCase() === tag.toLowerCase()) === idx);

            projects.push({
                name,
                url,
                urlLabel: label,
                bullets,
                tags,
                wide: this._plainText(name).length > 45 || /technical report/i.test(stackClean)
            });
        });
        return projects;
    }

    /* ── HTML rendering ── */

    _render({ education, skills, roles, projects }) {
        const eduCard = `
        <div class="cv-panel">
          <div class="cv-sec-head"><h2 class="cv-sec-title">Education</h2></div>
          <p class="cv-edu-school">${education.school}</p>
          <p class="cv-edu-meta">${education.meta}</p>
          <p class="cv-edu-diss">${education.dissertation}</p>
        </div>`;

        const skillsCard = `
        <details class="cv-panel cv-skills-panel" open>
          <summary class="cv-sec-head cv-skills-summary">
            <span class="cv-sec-title">Technical Skills</span>
            <span class="cv-panel-toggle" aria-hidden="true"></span>
          </summary>
          <div class="cv-skill-groups">
            ${skills.map(group => `
            <div>
              <p class="cv-skill-group-label">${group.label}</p>
              <div class="cv-chips">${group.items.map(item => `<span class="cv-chip">${item}</span>`).join('')}</div>
            </div>`).join('')}
          </div>
        </details>`;

        const timeline = `
        <section id="experience">
          <div class="cv-sec-head">
            <h2 class="cv-sec-title">Experience</h2>
          </div>
          <div class="cv-timeline">
            ${roles.map(role => `
            <article class="cv-role-card${role.active ? ' cv-role-card--active' : ''}">
              <div class="cv-role-top">
                <h3 class="cv-role-title">${role.title}</h3>
                <span class="cv-role-dates${role.active ? ' cv-role-dates--active' : ''}">${role.dates}</span>
              </div>
              <p class="cv-role-org">${role.orgUrl ? `<a href="${this._escapeAttr(role.orgUrl)}" target="_blank" rel="noopener">${role.org}</a>` : role.org} · ${role.location}</p>
              <ul class="cv-role-bullets">
                ${role.bullets.map(b => `<li>${b}</li>`).join('')}
              </ul>
              ${role.tags.length ? `<div class="cv-role-tags">${role.tags.map(tag => `<span class="cv-chip cv-chip--muted">${tag}</span>`).join('')}</div>` : ''}
            </article>`).join('')}
          </div>
        </section>`;

        const projectsHtml = `
        <section id="cv-projects">
          <div class="cv-sec-head">
            <h2 class="cv-sec-title">Selected Projects &amp; Writing</h2>
            <span class="cv-sec-sub">Full list on /portfolio</span>
          </div>
          <div class="cv-proj-grid">
            ${projects.map(project => `
            <article class="cv-proj-card${project.wide ? ' cv-proj-card--wide' : ''}">
              <div class="cv-proj-head">
                <h3 class="cv-proj-name">${project.name}</h3>
                ${project.url ? `<a class="cv-proj-link" href="${this._escapeAttr(project.url)}" target="_blank" rel="noopener">${project.urlLabel}</a>` : (project.urlLabel ? `<span class="cv-sec-sub">${project.urlLabel}</span>` : '')}
              </div>
              <ul class="cv-role-bullets">
                ${project.bullets.map(b => `<li>${b}</li>`).join('')}
              </ul>
              ${project.tags.length ? `<div class="cv-role-tags">${project.tags.map(tag => `<span class="cv-chip cv-chip--muted">${tag}</span>`).join('')}</div>` : ''}
            </article>`).join('')}
          </div>
        </section>`;

        return `
        <div class="cv-dossier-grid">
          <aside class="cv-rail">${eduCard}${skillsCard}</aside>
          <div class="cv-main-col">
            ${timeline}
            ${projectsHtml}

          </div>
        </div>`;
    }
}

if (typeof module !== 'undefined' && require.main === module) {
    const latex = require('node:fs').readFileSync(0, 'utf8');
    process.stdout.write(new CVParser().parse(latex));
}
