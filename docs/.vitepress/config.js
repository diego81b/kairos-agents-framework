import { defineConfig } from 'vitepress'
import { createRequire } from 'module'

const require = createRequire(import.meta.url)
const { version } = require('../../package.json')

export default defineConfig({
  srcDir: '..',
  srcExclude: [
    '**/node_modules/**',
    'docs/.vitepress/**',
    'internal/**',
    'AGENTS.md',
    'README.md',
    'CLAUDE.md',
    'DEPLOYMENT.md',
    'LICENSE',
    'netlify.toml',
    'package.json',
    'package-lock.json',
    'docs/changelog.md'
  ],

  rewrites: {
    'docs/:slug*': ':slug*',
    'CHANGELOG.md': 'changelog.md'
  },

  title: 'KAIROS Framework',
  description: 'AI agents that analyse, build, review and test your change, and ask you when there is a real decision to make.',
  lang: 'en-US',

  head: [
    ['meta', { name: 'theme-color', content: '#003D7A' }],
    ['meta', { property: 'og:title', content: `KAIROS Framework v${version}` }],
    ['meta', { property: 'og:description', content: 'AI agents that analyse, build, review and test your change, and ask you when there is a real decision to make.' }]
  ],

  themeConfig: {
    nav: [
      { text: 'Quick start', link: '/quick-start' },
      { text: 'Use cases', link: '/use-cases' },
      {
        text: 'Setup',
        items: [
          { text: 'Compare the tools', link: '/setup/' },
          { text: 'Claude Code', link: '/setup/claude-code' },
          { text: 'Cursor', link: '/setup/cursor' },
          { text: 'VS Code', link: '/setup/vscode' },
          { text: 'JetBrains', link: '/setup/jetbrains' },
          { text: 'Codex CLI', link: '/setup/codex' },
          { text: 'OpenCode', link: '/setup/opencode' },
          { text: 'Kimi Code', link: '/setup/kimi-code' }
        ]
      },
      {
        text: 'Reference',
        items: [
          { text: 'Settings', link: '/customizing' },
          { text: 'Pipeline options', link: '/setup/templates' },
          { text: 'The agents', link: '/agents' },
          { text: 'Skills and tools', link: '/skills-mcp' },
          { text: 'Files of a run', link: '/run-files' }
        ]
      },
      { text: "What's new", link: '/whats-new' },
      { text: `v${version}`, link: '/changelog' }
    ],

    sidebar: [
      {
        text: 'Start here',
        items: [
          { text: 'What is KAIROS?', link: '/overview' },
          { text: 'Quick start', link: '/quick-start' },
          { text: 'How a run works', link: '/how-it-works' },
          { text: 'Use cases', link: '/use-cases' },
          { text: "What's new in v10", link: '/whats-new' },
          { text: 'FAQ', link: '/faq' }
        ]
      },
      {
        text: 'Using KAIROS',
        collapsed: false,
        items: [
          { text: 'What you start yourself', link: '/on-demand' },
          { text: 'Autopilot', link: '/autopilot' },
          { text: 'Review and fixes', link: '/agentic-loop' },
          { text: 'QA and browser checks', link: '/qa' },
          { text: 'Tests and changelog', link: '/tests-and-changelog' },
          { text: 'Layered Mode', link: '/layered-mode' },
          { text: 'Dashboard', link: '/dashboard' }
        ]
      },
      {
        text: 'Configure',
        collapsed: false,
        items: [
          { text: 'Settings', link: '/customizing' },
          { text: 'Pipeline options', link: '/setup/templates' },
          { text: 'Keeping token use down', link: '/token-use' },
          { text: 'Secrets', link: '/secrets-guard' }
        ]
      },
      {
        text: 'Setup by tool',
        collapsed: true,
        items: [
          { text: 'Compare the tools', link: '/setup/' },
          { text: 'Claude Code', link: '/setup/claude-code' },
          { text: 'Cursor', link: '/setup/cursor' },
          { text: 'VS Code', link: '/setup/vscode' },
          { text: 'JetBrains', link: '/setup/jetbrains' },
          { text: 'Codex CLI', link: '/setup/codex' },
          { text: 'OpenCode', link: '/setup/opencode' },
          { text: 'Kimi Code', link: '/setup/kimi-code' }
        ]
      },
      {
        text: 'Reference',
        collapsed: false,
        items: [
          { text: 'The agents', link: '/agents' },
          { text: 'Skills and tools', link: '/skills-mcp' },
          { text: 'Files of a run', link: '/run-files' },
          { text: 'Quality', link: '/metrics' },
          { text: 'Changelog', link: '/changelog' },
          { text: 'License and support', link: '/license' }
        ]
      },
      {
        text: 'Full text: agents',
        collapsed: true,
        items: [
          { text: 'Copy the files', link: '/agent-files' },
          { text: 'Copy the Layered Mode files', link: '/agent-files-team' },
          {
            text: 'In a run',
            collapsed: true,
            items: [
              { text: 'Orchestrator', link: '/agents/orchestrator-agent' },
              { text: 'Impact Assessment', link: '/agents/impact-assessment-agent' },
              { text: 'PM', link: '/agents/pm-agent' },
              { text: 'Architect', link: '/agents/architect-agent' },
              { text: 'Implementer, tests first', link: '/agents/implementer-tdd-agent' },
              { text: 'Implementer, code first', link: '/agents/implementer-coder-agent' },
              { text: 'Code Reviewer', link: '/agents/code-reviewer-agent' },
              { text: 'Security Reviewer', link: '/agents/security-reviewer-agent' },
              { text: 'Test Verifier', link: '/agents/test-verifier-agent' },
              { text: 'QA', link: '/agents/qa-agent' },
              { text: 'Documentation', link: '/agents/documentation-agent' },
              { text: 'Release Planner', link: '/agents/release-planner-agent' }
            ]
          },
          {
            text: 'Started by you',
            collapsed: true,
            items: [
              { text: 'Context Extractor', link: '/agents/context-extractor-agent' },
              { text: 'Bug Triage', link: '/agents/bug-triage-agent' },
              { text: 'Retrospective', link: '/agents/retrospective-agent' },
              { text: 'Improvement Advisor', link: '/agents/improvement-advisor-agent' },
              { text: 'Dependency Audit', link: '/agents/dependency-audit-agent' }
            ]
          },
          {
            text: 'Layered Mode',
            collapsed: true,
            items: [
              { text: 'Lead', link: '/agents/team/implementer-lead-agent' },
              { text: 'Tests', link: '/agents/team/teammate-tests-agent' },
              { text: 'Backend', link: '/agents/team/teammate-backend-agent' },
              { text: 'Frontend', link: '/agents/team/teammate-frontend-agent' },
              { text: 'Database', link: '/agents/team/teammate-database-agent' }
            ]
          }
        ]
      },
      {
        text: 'Full text: skills',
        collapsed: true,
        items: [
          {
            text: 'You can call these',
            collapsed: true,
            items: [
              { text: 'Changelog', link: '/skills/changelog/SKILL' },
              { text: 'Threat model', link: '/skills/threat-model/SKILL' },
              { text: 'Contract checklist', link: '/skills/contract-checklist/SKILL' },
              { text: 'Migration safety', link: '/skills/migration-safety/SKILL' },
              { text: 'Code simplification', link: '/skills/code-simplification/SKILL' }
            ]
          },
          {
            text: 'Used by the agents',
            collapsed: true,
            items: [
              { text: 'Analysis discipline', link: '/skills/analysis-discipline/SKILL' },
              { text: 'Coding discipline', link: '/skills/coding-discipline/SKILL' },
              { text: 'Test scope', link: '/skills/test-scope/SKILL' },
              { text: 'Secrets access', link: '/skills/secrets-access/SKILL' },
              { text: 'Secrets guard limits', link: '/skills/secrets-access/hook' },
              { text: 'Constraint taxonomy', link: '/skills/constraint-taxonomy/SKILL' },
              { text: 'QA browser run', link: '/skills/qa-browser-run/SKILL' },
              { text: 'Artifact template', link: '/skills/artifact-template/SKILL' },
              { text: 'Artifact template for reviews', link: '/skills/artifact-template/review' },
              { text: 'Artifact bookkeeping', link: '/skills/artifact-bookkeeping/SKILL' },
              { text: 'Issue text', link: '/skills/issue-text/SKILL' },
              { text: 'Issue tracker comment', link: '/skills/issue-tracker-comment/SKILL' },
              { text: 'Agent contract', link: '/skills/agent-contract/SKILL' }
            ]
          },
          {
            text: 'Used by the orchestrator',
            collapsed: true,
            items: [
              { text: 'Resume', link: '/skills/orchestrator-resume/SKILL' },
              { text: 'Run choices', link: '/skills/orchestrator-run-choices/SKILL' },
              { text: 'Readiness', link: '/skills/orchestrator-readiness/SKILL' },
              { text: 'Profiles', link: '/skills/orchestrator-profiles/SKILL' },
              { text: 'Repro patch', link: '/skills/orchestrator-repro-patch/SKILL' },
              { text: 'Autonomy', link: '/skills/orchestrator-autonomy/SKILL' },
              { text: 'Autopilot', link: '/skills/orchestrator-autopilot/SKILL' },
              { text: 'Layered Mode', link: '/skills/orchestrator-layered/SKILL' },
              { text: 'Review', link: '/skills/orchestrator-review/SKILL' },
              { text: 'QA browser', link: '/skills/orchestrator-qa-browser/SKILL' },
              { text: 'QA delivery', link: '/skills/orchestrator-qa-delivery/SKILL' },
              { text: 'Write-back', link: '/skills/orchestrator-writeback/SKILL' },
              { text: 'Close-out', link: '/skills/orchestrator-closeout/SKILL' }
            ]
          }
        ]
      },
      {
        text: 'Full text: commands',
        collapsed: true,
        items: [
          { text: '/kairos:setup', link: '/commands/setup' },
          { text: '/kairos:dashboard', link: '/commands/dashboard' },
          { text: '/kairos:usage', link: '/commands/usage' },
          { text: '/kairos:view', link: '/commands/view' }
        ]
      }
    ],

    socialLinks: [
      { icon: 'github', link: 'https://github.com/diego81b/kairos-agents-framework' }
    ],

    footer: {
      message: `KAIROS Framework v${version} — Released under the AGPL-3.0 License.`,
      copyright: 'Copyright © 2026 Diego Baldeschi - Florence, Italy'
    },

    editLink: {
      pattern: 'https://github.com/diego81b/kairos-agents-framework/edit/main/:path',
      text: 'Edit this page on GitHub'
    },

    outline: [2, 3],

    search: {
      provider: 'local'
    }
  }
})
