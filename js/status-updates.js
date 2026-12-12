const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const weekends = ['Saturday', 'Sunday'];
const allDays = [...weekdays, ...weekends];

const API_BASE = 'https://indigo-worker.soft-resonance-63c0.workers.dev';
const GIST_URL = 'https://gist.githubusercontent.com/Lem0naise/5a9a13fb6f77909b8d2833f9e69565cb/raw/schedule.json';

const WEATHER_ICONS = {
    0: '☀', 1: '☀', 2: '⛅', 3: '☁',
    45: '🌫', 48: '🌫', 51: '🌧', 53: '🌧',
    55: '🌧', 56: '🌨', 57: '🌨', 61: '🌧',
    63: '🌧', 65: '🌧', 66: '🌨', 67: '🌧',
    71: '❄', 73: '❄', 75: '❄', 77: '❄',
    80: '🌧', 81: '🌧', 82: '🌧', 85: '❄',
    86: '❄', 95: '⛈', 96: '⛈', 99: '⛈'
};

const WEATHER_LABELS = {
    0: 'CLEAR', 1: 'SUNNY', 2: 'CLOUDS', 3: 'CLOUDY',
    45: 'FOG', 48: 'FOG', 51: 'RAIN', 53: 'RAIN',
    55: 'RAIN', 56: 'ICE', 57: 'ICE', 61: 'RAIN',
    63: 'RAIN', 65: 'STORM', 66: 'ICE', 67: 'STORM',
    71: 'SNOW', 73: 'SNOW', 75: 'SNOW', 77: 'SNOW',
    80: 'RAIN', 81: 'RAIN', 82: 'STORM', 85: 'SNOW',
    86: 'SNOW', 95: 'STORM', 96: 'STORM', 99: 'STORM'
};

const POSES = {
    coding: {
        label: 'coding at my desk',
        lines: [
            '         .---.      ',
            '   _O_   |o_o| c[_] ',
            '  /|====+-----+     ',
            '  / \\   |     |     '
        ],
        companion: '=^.^='
    },
    sleeping: {
        label: '....zzzzzz....',
        lines: [
            '      z   Z   z     ',
            '  | _O_           | ',
            '  |/( )========== | ',
            '  |_______________| '
        ],
        companion: '=u.u='
    },
    lectures: {
        label: 'in lectures',
        lines: [
            '        +-------+   ',
            '   _O_  | a + b |   ',
            '  /|\\_  +-------+   ',
            '   / \\   |     |    '
        ],
        companion: '     '
    },
    eating: {
        label: 'grabbing a bite',
        lines: [
            '         (  (       ',
            '   _O_   \\__/ c[_]  ',
            '  /|====+-----+     ',
            '   / \\  |     |     '
        ],
        companion: '=^.^='
    },
    climbing: {
        label: 'bouldering!',
        lines: [
            '        |  *   o    ',
            '    _O/ |  o        ',
            '   / |  |    *   o  ',
            '    / \\ |  o        '
        ],
        companion: '     '
    },
    running: {
        label: 'out for a run!',
        lines: [
            '                    ',
            '          _O_       ',
            '    =   \\  |  /     ',
            '     =   /   \\      '
        ],
        companion: '     '
    },
    train: {
        label: 'on the train..',
        lines: [
            '   .-------------.  ',
            '   |  _O_ |      |  ',
            '   |-/-|-\\+------|  ',
            '     o-o     o-o    '
        ],
        companion: '     '
    },
    packing: {
        label: 'packing my bag...',
        lines: [
            '                    ',
            '    _O_    .____.   ',
            '   / | \\   | == |   ',
            '    / \\    |____|   '
        ],
        companion: '=^.^='
    },
    music: {
        label: 'listening to music',
        lines: [
            '     ♪        ♫     ',
            '    dO_b            ',
            '   \\ | /     [===]  ',
            '    / \\      |   |  '
        ],
        companion: '=^o^='
    },
    chilling: {
        label: 'chilling',
        lines: [
            '                    ',
            '    _O_       c[_]  ',
            '   / | \\     [===]  ',
            '    / \\      |   |  '
        ],
        companion: '=^.^='
    }
};

const POSE_ORDER = Object.keys(POSES);

const schedule = [
    { screen: '....zzzzzz....', days: allDays, start: 23, end: 7 },
    { screen: 'weekend :)', days: weekends, start: 0, end: 24 },
    { screen: 'unwinding', days: weekdays, start: 0, end: 24 }
];

class StatusUpdates {
    constructor() {
        this.ascTimes   = document.querySelectorAll('.asc-time-display');
        this.ascDays    = document.querySelectorAll('.asc-day');
        this.ascActs    = document.querySelectorAll('.asc-act');
        this.ascSBubs   = document.querySelectorAll('.asc-s-bub');
        this.ascWIcos   = document.querySelectorAll('.asc-w-icon');
        this.ascWLbls   = document.querySelectorAll('.asc-w-lbl');
        this.ascWSkies  = document.querySelectorAll('.asc-w-sky');
        this.ascTemps   = document.querySelectorAll('.asc-temp');
        this.ascKudos   = document.querySelectorAll('.asc-kudos');
        this.ascStreaks = document.querySelectorAll('.asc-streak');
        this.ascTotals  = document.querySelectorAll('.asc-total');
        this.ascLasts   = document.querySelectorAll('.asc-last');
        this.desktopRoom = document.getElementById('ascii-room');
        this.mobileRoom  = document.getElementById('ascii-room-mob');
        this.summaryEl   = document.getElementById('workbench-summary');

        this.intervals = [];
        this.songIsPlaying = false;
        this.recentPush = false;
        this.manualPoseIndex = -1;
        this.liveState = { time: '', day: '', activity: '', weather: '', repo: '', song: '' };

        this.init();
    }

    setInterval(fn, ms) {
        const id = window.setInterval(fn, ms);
        this.intervals.push(id);
        return id;
    }

    clearAllIntervals() {
        this.intervals.forEach(function (id) { clearInterval(id); });
        this.intervals = [];
        this.stopMarquee('_song');
    }

    bindVisibility() {
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.stopMarquee('_song');
                return;
            }
            this.applyCurrentlyDoing();
            this.applyWeatherStatus();
            this.applySpotifyStatus();
        });
    }

    bindPoseClick() {
        const scenes = document.querySelectorAll('.asc-pose');
        scenes.forEach((el) => {
            el.addEventListener('click', () => {
                if (this.manualPoseIndex === -1) {
                    const currentIdx = POSE_ORDER.indexOf(this.resolveAutoPose());
                    this.manualPoseIndex = (currentIdx + 1) % POSE_ORDER.length;
                } else if (this.manualPoseIndex + 1 >= POSE_ORDER.length) {
                    this.manualPoseIndex = -1;
                } else {
                    this.manualPoseIndex += 1;
                }
                this.applyCurrentlyDoing();
            });
        });
    }

    async init() {
        const overrides = await this.getGistOverrides();
        if (overrides.length > 0) {
            schedule.unshift(...overrides);
        }

        this.bindVisibility();
        this.bindPoseClick();
        this.startClock();
        this.loadGitHubActivity();
        this.applyCurrentlyDoing();
        this.applyWeatherStatus();
        this.applySpotifyStatus();
        this.initKudos();

        this.setInterval(() => {
            if (document.hidden) return;
            this.applyCurrentlyDoing();
            this.applyWeatherStatus();
        }, 60000);
        this.setInterval(() => {
            if (document.hidden) return;
            this.applySpotifyStatus();
        }, 60000);
    }

    initKudos() {
        var self = this;
        if (window.fetchTotalCount) {
            window.fetchTotalCount().then(function (total) {
                self.updateAsciiFields(self.ascKudos, total.toLocaleString(), 10);
            }).catch(function () {});
        }
    }

    async getGistOverrides() {
        try {
            if (window.GistLoader) {
                const data = await GistLoader.fetchGistJson('Lem0naise', '5a9a13fb6f77909b8d2833f9e69565cb', 'schedule.json');
                return Array.isArray(data) ? data : [];
            }
            const res = await fetch(GIST_URL);
            if (!res.ok) return [];
            const data = await res.json();
            return Array.isArray(data) ? data : [];
        } catch (e) {
            return [];
        }
    }

    updateAsciiFields(elements, text, maxLength, align = 'left') {
        if (!elements || elements.length === 0) return;

        let safeText = text.length > maxLength ? text.substring(0, maxLength - 2) + '..' : text;
        let paddedText = align === 'right' ? safeText.padStart(maxLength, ' ') : safeText.padEnd(maxLength, ' ');
        let formattedHTML = paddedText.replace(/ /g, '&nbsp;');

        elements.forEach(el => {
            el.innerHTML = formattedHTML;
        });
    }

    setAsciiHTML(elements, html, maxLength, align) {
        if (!elements || elements.length === 0) return;
        align = align || 'left';
        var plain = (html || '').replace(/<[^>]*>/g, '');
        var safeText = plain.length > maxLength ? plain.substring(0, maxLength - 2) + '..' : plain;
        var pad = Math.max(0, maxLength - plain.length);
        var result = html;
        if (plain.length > maxLength) {
            result = safeText;
            pad = Math.max(0, maxLength - safeText.length);
        }
        if (align === 'right') {
            result = ' '.repeat(pad) + result;
        } else {
            result = result + ' '.repeat(pad);
        }
        elements.forEach(function (el) {
            el.scrollLeft = 0;
            el.innerHTML = result.replace(/ /g, '&nbsp;');
        });
    }

    getLondonParts(date = new Date()) {
        const fmt = new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Europe/London',
            weekday: 'long',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
        });
        const parts = Object.fromEntries(fmt.formatToParts(date).map(p => [p.type, p.value]));
        const hour24 = parseInt(parts.hour, 10) % 24;
        return {
            day: parts.weekday,
            year: parts.year,
            month: parts.month,
            date: parts.day,
            hour: hour24,
            minute: parseInt(parts.minute, 10),
            minuteStr: parts.minute,
            dateStr: `${parts.year}-${parts.month}-${parts.day}`
        };
    }

    startClock() {
        const updateClock = () => {
            const p = this.getLondonParts();
            const ampm = p.hour >= 12 ? 'PM' : 'AM';
            const h12 = (p.hour % 12) || 12;
            const timeStr = `${h12}:${p.minuteStr} ${ampm}`;
            this.liveState.time = timeStr;
            this.updateAsciiFields(this.ascTimes, timeStr, 8, 'right');
        };
        updateClock();
        this.setInterval(updateClock, 1000);
    }

    /* ── GitHub activity ─────────────────────────── */
    async getCodingStreak() {
        const cached = localStorage.getItem('codingStreak');
        if (cached) {
            const parsed = JSON.parse(cached);
            if (Date.now() - parsed.timestamp < 60 * 60 * 1000 && parsed.data && parsed.data.createdAt) {
                return parsed.data;
            }
        }
        try {
            const res = await fetch(`${API_BASE}/github`);
            if (!res.ok) throw new Error('Worker github fetch failed');
            const data = await res.json();
            if (data && data.createdAt) {
                localStorage.setItem('codingStreak', JSON.stringify({ data, timestamp: Date.now() }));
                return data;
            }
        } catch (e) {}

        try {
            const res = await fetch('https://api.github.com/users/Lem0naise');
            if (res.ok) {
                const user = await res.json();
                const data = { createdAt: user.created_at, totalContributions: null };
                localStorage.setItem('codingStreak', JSON.stringify({ data, timestamp: Date.now() }));
                return data;
            }
        } catch (e) {}
        return { streak: 0 };
    }

    async getRecentGitHubActivity() {
        var cached = localStorage.getItem('githubActivity');
        if (cached) {
            var parsed = JSON.parse(cached);
            if (Date.now() - parsed.timestamp < 60 * 60 * 1000) return parsed.data;
        }
        try {
            const res = await fetch('https://api.github.com/users/Lem0naise/events/public');
            if (!res.ok) throw new Error('API limit');
            const events = await res.json();
            const pushEvent = events.find(e => e.type === 'PushEvent');
            if (pushEvent) {
                var data = { repo: pushEvent.repo.name, date: pushEvent.created_at };
                localStorage.setItem('githubActivity', JSON.stringify({ data: data, timestamp: Date.now() }));
                return data;
            }
        } catch (e) {}
        return null;
    }

    async loadGitHubActivity() {
        try {
            const [activity, githubData] = await Promise.all([
                this.getRecentGitHubActivity(),
                this.getCodingStreak()
            ]);

            if (githubData.createdAt) {
                const created = new Date(githubData.createdAt);
                const now = new Date();
                var years = now.getFullYear() - created.getFullYear();
                var months = now.getMonth() - created.getMonth();
                var days = now.getDate() - created.getDate();
                if (days < 0) { months--; days += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
                if (months < 0) { years--; months += 12; }
                var activeStr = years + 'yr ' + months + 'mo ' + days + 'd';
                this.updateAsciiFields(this.ascStreaks, activeStr, 13);
            } else {
                this.updateAsciiFields(this.ascStreaks, '--', 13);
            }

            if (typeof githubData.totalContributions === 'number' && githubData.totalContributions > 0) {
                this.updateAsciiFields(this.ascTotals, githubData.totalContributions.toLocaleString(), 10);
            } else {
                this.updateAsciiFields(this.ascTotals, '--', 10);
            }

            if (activity && activity.repo) {
                if (activity.date) {
                    const ageMs = Date.now() - new Date(activity.date).getTime();
                    this.recentPush = ageMs >= 0 && ageMs < 12 * 60 * 60 * 1000;
                }
                var repoName = activity.repo.split('/')[1] || activity.repo;
                this.liveState.repo = repoName;
                var maxRepo = 11;
                if (repoName.length > maxRepo) repoName = repoName.substring(0, maxRepo - 1) + '\u2026';
                var link = '<a href="https://github.com/' + activity.repo + '" target="_blank" rel="noopener">' + repoName + '</a>';
                this.setAsciiLink(this.ascLasts, link, 12);
                if (this.manualPoseIndex === -1) this.applyCurrentlyDoing();
            } else {
                this.setAsciiLink(this.ascLasts, '--', 12);
            }
            this.updateSummary();
        } catch (e) {
            this.setAsciiLink(this.ascLasts, '--', 12);
        }
    }

    setAsciiLink(elements, html, maxLength) {
        if (!elements || elements.length === 0) return;
        var div = document.createElement('div');
        div.innerHTML = html;
        var visible = div.textContent || '';
        var pad = maxLength - visible.length;
        if (pad < 0) pad = 0;
        var padded = html;
        for (var i = 0; i < pad; i++) padded += '&nbsp;';
        elements.forEach(function (el) {
            el.innerHTML = padded;
        });
    }

    /* ── Spotify ──────────────────────────────────── */
    async getSpotifyStatus() {
        try {
            const res = await fetch(`${API_BASE}/spotify`);
            return await res.json();
        } catch (e) { return null; }
    }

    async applySpotifyStatus() {
        const song = await this.getSpotifyStatus();
        let displayStr = '';

        this.songIsPlaying = Boolean(song && song.isPlaying);

        if (song && song.isPlaying) {
            displayStr = song.title + ' — ' + song.artist;
        } else if (song && song.lastPlayed) {
            displayStr = song.lastPlayed.title + ' — ' + song.lastPlayed.artist;
        }

        this.liveState.song = displayStr;

        if (!displayStr) {
            this.stopMarquee('_song');
            this.updateAsciiFields(this.ascSBubs, '', 20, 'right');
        } else {
            this.startMarquee('_song', this.ascSBubs, displayStr, 20, 'right');
        }

        if (this.manualPoseIndex === -1) {
            this.applyCurrentlyDoing();
        }
        this.updateSummary();
    }

    startMarquee(key, elements, text, width, align) {
        if (document.hidden) return;
        this.stopMarquee(key);

        if (text.length <= width) {
            this.updateAsciiFields(elements, text, width, align);
            return;
        }

        const sep = key === '_song' ? '  ♪  ' : '  ';
        const target = text + sep;
        let pos = 0;

        const tick = () => {
            let segment = '';
            for (let i = 0; i < width; i++) {
                segment += target[(pos + i) % target.length];
            }
            this.updateAsciiFields(elements, segment, width, align);
            pos = (pos + 1) % target.length;
        };

        tick();
        this[key + 'Timer'] = window.setInterval(tick, 350);
    }

    stopMarquee(key) {
        if (this[key + 'Timer']) {
            clearInterval(this[key + 'Timer']);
            this[key + 'Timer'] = null;
        }
    }

    /* ── Activity & Stick Figure ─────────────────── */
    generateCurrentlyDoing() {
        const p = this.getLondonParts();
        const day = p.day;
        const hour = p.hour;
        const minute = p.minute;
        const dateStr = p.dateStr;

        for (const ev of schedule) {
            if (ev.date && ev.date !== dateStr) continue;
            if (ev.days.includes(day)) {
                if (ev.start > ev.end) {
                    if (hour >= ev.start || hour < ev.end) return { msg: ev, hour, minute, day };
                } else {
                    if (hour >= ev.start && hour < ev.end) return { msg: ev, hour, minute, day };
                }
            }
        }
        return { msg: schedule[schedule.length - 1], hour, minute, day };
    }

    resolveAutoPose(screenText) {
        const text = (screenText || this.generateCurrentlyDoing().msg.screen || '').toLowerCase();
        if (text.includes('zzzz') || text.includes('sleep')) return 'sleeping';
        if (text.includes('breakfast') || text.includes('dinner') || text.includes('eating') || text.includes('lunch')) return 'eating';
        if (text.includes('lecture') || text.includes('study') || text.includes('class')) return 'lectures';
        if (text.includes('climb') || text.includes('boulder')) return 'climbing';
        if (text.includes('parkrun') || text.includes('run')) return 'running';
        if (text.includes('train') || text.includes('commut')) return 'train';
        if (text.includes('pack')) return 'packing';
        if (text.includes('bot') || text.includes('code') || text.includes('build') || text.includes('hack')) return 'coding';
        if (this.songIsPlaying) return 'music';
        if (this.recentPush) return 'coding';
        return 'chilling';
    }

    renderPose(poseName) {
        const pose = POSES[poseName] || POSES.chilling;
        const updateRoom = (root, width, withCompanion) => {
            if (!root) return;
            for (let i = 0; i < 4; i++) {
                const el = root.querySelector('.asc-p' + i);
                if (!el) continue;
                let line = pose.lines[i] || '';
                if (withCompanion) {
                    const tail = i === 3 ? ' ' + pose.companion : '      ';
                    line = line + tail;
                }
                const padded = line.slice(0, width).padEnd(width, ' ');
                el.innerHTML = padded.replace(/ /g, '&nbsp;');
            }
        };
        updateRoom(this.desktopRoom, 26, true);
        updateRoom(this.mobileRoom, 20, false);
    }

    applyCurrentlyDoing() {
        const doing = this.generateCurrentlyDoing();
        const isManual = this.manualPoseIndex !== -1;
        const poseName = isManual ? POSE_ORDER[this.manualPoseIndex] : this.resolveAutoPose(doing.msg.screen);
        const rawScreen = isManual ? POSES[poseName].label : (doing.msg.screen || '').trim();

        this.liveState.day = doing.day;
        this.liveState.activity = rawScreen;

        this.setAsciiHTML(this.ascActs, rawScreen, 24, 'left');
        this.updateAsciiFields(this.ascDays, doing.day.toUpperCase(), 9);
        this.renderPose(poseName);
        this.updateSummary();
    }

    /* ── Weather ──────────────────────────────────── */
    async getWeatherStatus() {
        const cached = localStorage.getItem('weather');
        if (cached) {
            const parsed = JSON.parse(cached);
            const hasTemp = parsed.data && parsed.data.hourly && Array.isArray(parsed.data.hourly.temperature_2m);
            if (hasTemp && Date.now() - parsed.timestamp < 10 * 60 * 1000) return parsed.data;
        }
        try {
            const res = await fetch('https://api.open-meteo.com/v1/forecast?latitude=50.9065&longitude=-1.4063&hourly=weather_code,temperature_2m&forecast_days=1');
            const data = await res.json();
            localStorage.setItem('weather', JSON.stringify({ data, timestamp: Date.now() }));
            return data;
        } catch (e) { return null; }
    }

    getWeatherSky(code, hour) {
        const isNight = hour >= 20 || hour < 6;
        if (code === 0 || code === 1) return isNight ? '.  *   . ' : '\\   |   /';
        if (code === 2 || code === 3) return '  ~   ~  ';
        if (code === 45 || code === 48) return '~ ~ ~ ~ ~';
        if ((code >= 56 && code <= 57) || (code >= 71 && code <= 77) || code === 85 || code === 86) return ' *  *  * ';
        if (code >= 51) return ' /  /  / ';
        return '  ~   ~  ';
    }

    async applyWeatherStatus() {
        const data = await this.getWeatherStatus();
        if (!data || !data.hourly) return;

        const p = this.getLondonParts();
        const hourPrefix = `${p.dateStr}T${String(p.hour).padStart(2, '0')}:00`;
        const idx = data.hourly.time.findIndex(t => t.startsWith(hourPrefix));
        const code = idx !== -1 ? data.hourly.weather_code[idx] : 3;
        const temp = idx !== -1 && Array.isArray(data.hourly.temperature_2m)
            ? Math.round(data.hourly.temperature_2m[idx])
            : null;

        const isNight = p.hour >= 20 || p.hour < 6;
        const icon = (isNight && (code === 0 || code === 1)) ? '☾' : (WEATHER_ICONS[code] || '☁');
        const label = WEATHER_LABELS[code] || 'UNKNOWN';
        const sky = this.getWeatherSky(code, p.hour);
        const tempStr = temp !== null ? `${temp}°C · ${label.toLowerCase()}` : label.toLowerCase();

        this.liveState.weather = tempStr;

        this.ascWIcos.forEach(function (el) {
            el.textContent = icon;
            el.className = 'asc-accent asc-w-icon';
        });
        this.updateAsciiFields(this.ascWLbls, label, 7);
        this.updateAsciiFields(this.ascWSkies, sky, 9);
        this.updateAsciiFields(this.ascTemps, tempStr, 14);
        this.updateSummary();
    }

    updateSummary() {
        if (!this.summaryEl) return;
        const parts = [];
        if (this.liveState.time && this.liveState.day) {
            parts.push(`${this.liveState.time} ${this.liveState.day} in Southampton`);
        }
        if (this.liveState.weather) parts.push(`weather ${this.liveState.weather}`);
        if (this.liveState.activity) parts.push(`currently ${this.liveState.activity}`);
        if (this.liveState.repo) parts.push(`latest GitHub push to ${this.liveState.repo}`);
        if (this.liveState.song) parts.push(`music ${this.liveState.song}`);
        if (parts.length > 0) {
            this.summaryEl.textContent = 'Live status board: ' + parts.join(', ') + '.';
        }
    }
}
