# FirstRole Kit — Graduate Job Finder and Resume Builder

![FirstRole Kit logo](public/logo.svg)

FirstRole Kit is a free, MIT-licensed workspace for college graduates searching for their **first job**, an **entry-level role**, or an **internship**. Filter employer listings, prepare your resume, open the employer’s application, and track your progress from one browser.

![FirstRole Kit job discovery screen with sample listings](docs/job-search.png)

[Use FirstRole Kit online](https://firstrole-kit.fairpitch1.chatgpt.site) · [Download releases](https://github.com/itspsr/firstrole-kit/releases)

## Install and run

Requires **Node.js 22 or newer** and npm. No accounts, database, or API keys are needed.

```bash
git clone https://github.com/itspsr/firstrole-kit.git
cd firstrole-kit
npm start
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173).

### Install the packaged CLI

Download the `firstrole-kit-1.1.0.tgz` package, then run:

```bash
npm install -g ./firstrole-kit-1.1.0.tgz
firstrole-kit
```

Build a tarball yourself from a checkout with `npm pack`. The project has no runtime dependencies.

## How it works

1. **Find graduate jobs.** Search by role, location, and role type, or combine the quick filters for India, remote work, and internships. Open the LinkedIn and Indeed searches for broader coverage. Add application links you find there to the tracker.
2. **Prepare your resume.** Select an existing PDF, DOCX, or DOC file up to 10 MB, or fill out the resume builder and use the browser’s print dialog to save a PDF. The resume checklist covers education, projects, results, and links.
3. **Apply.** Open the employer’s application, attach your resume, and submit on the employer’s site. FirstRole Kit saves the role to the tracker when you open it from the application checklist.
4. **Track progress.** Manually update your status to Applied, Interviewing, Offer, or Closed. Review totals by stage and export a CSV for spreadsheets.

![Animated walkthrough showing job discovery, resume preview and application tracking with sample data](docs/demo.gif)

![Resume builder preview with fictional graduate details](docs/resume-builder.png)

## Job sources and coverage

The server uses the read-only [Greenhouse Job Board API](https://docs.greenhouse.io/job-board) with configurable public employer boards. It filters titles for common graduate and early-career terms. Read each listing for country, visa, graduation date, and experience requirements. The screenshots and animation show sample data.

| Setting | Default | Purpose |
| --- | --- | --- |
| `FIRSTROLE_BOARDS` | `stripe,cloudflare,databricks,figma` | Comma-separated public employer board tokens |
| `PORT` | `4173` | Local HTTP port |
| `HOST` | `127.0.0.1` | Listen on loopback by default. Use HTTPS in front of any public deployment |

The public website fetches listings directly from Greenhouse using the default employer boards. The installed app fetches listings through its local Node.js server and supports custom board settings. In-app listings depend on board availability and require outbound HTTPS access to `boards-api.greenhouse.io`. Job board search links and the manual tracker are available even when the employer feeds are unavailable. For campus or regional coverage, choose board tokens from employers that recruit in your location.

## Privacy

Resume drafts and selected files stay in the current browser tab. They are never sent to the FirstRole Kit server. The tracker uses local browser storage and can be cleared by removing saved roles or clearing site data. Employers and external job boards handle everything you enter after leaving FirstRole Kit under their own terms.

## License

[MIT](LICENSE)
