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
  description: 'Intelligent multi-agent SDLC orchestration framework',
  lang: 'en-US',

  head: [
    ['meta', { name: 'theme-color', content: '#003D7A' }],
    ['meta', { property: 'og:title', content: `KAIROS Framework v${version}` }],
    ['meta', { property: 'og:description', content: 'The Right Moment for Development - multi-agent AI orchestration' }]
  ],

  themeConfig: {
    nav: [
      { text: 'Overview', link: '/overview' },
      { text: '🛫 Autopilot', link: '/autopilot' },
      { text: "What's new", link: '/whats-new' },
      {
        text: 'Agents',
        items: [
          { text: 'All Agents', link: '/agents' },
          { text: 'Agent Files (copy)', link: '/agent-files' },
          { text: 'Layered Mode Files (copy)', link: '/agent-files-team' }
        ]
      },
      {
        text: 'Setup',
        items: [
          { text: 'Setup Overview', link: '/setup/' },
          { text: 'Claude Code', link: '/setup/claude-code' },
          { text: 'Cursor IDE', link: '/setup/cursor' },
          { text: 'VS Code', link: '/setup/vscode' },
          { text: 'JetBrains', link: '/setup/jetbrains' },
          { text: 'OpenAI Codex CLI', link: '/setup/codex' },
          { text: 'OpenCode', link: '/setup/opencode' },
          { text: 'Kimi Code', link: '/setup/kimi-code' },
          { text: 'Pipeline Templates', link: '/setup/templates' },
          { text: 'Customizing KAIROS', link: '/customizing' }
        ]
      },
      { text: 'Workflow', link: '/workflow' },
      { text: `v${version}`, link: '/changelog' }
    ],

    sidebar: [
      {
        text: 'Getting Started',
        items: [
          { text: "What's new in v10", link: '/whats-new' },
          { text: '🛫 Autopilot', link: '/autopilot' },
          { text: 'What is KAIROS?', link: '/overview' },
          { text: 'Use Cases', link: '/use-cases' }
        ]
      },
      {
        text: 'Setup',
        collapsed: false,
        items: [
          { text: 'Overview', link: '/setup/' },
          { text: 'Claude Code', link: '/setup/claude-code' },
          { text: 'Cursor IDE', link: '/setup/cursor' },
          { text: 'VS Code', link: '/setup/vscode' },
          { text: 'JetBrains', link: '/setup/jetbrains' },
          { text: 'OpenAI Codex CLI', link: '/setup/codex' },
          { text: 'OpenCode', link: '/setup/opencode' },
          { text: 'Kimi Code', link: '/setup/kimi-code' },
          { text: 'Pipeline Templates', link: '/setup/templates' },
          { text: 'Customizing KAIROS', link: '/customizing' },
          { text: 'Models and effort', link: '/customizing#models-and-effort' },
          { text: 'Project documentation (Outline)', link: '/skills-mcp#project-documentation-outline' },
          { text: 'Keeping token use down', link: '/customizing#keeping-token-use-down' }
        ]
      },
      {
        text: 'Core Agents',
        collapsed: false,
        items: [
          { text: 'All Agents Overview', link: '/agents' },
          {
            text: 'Agent Files (copy)',
            link: '/agent-files',
            collapsed: true,
            items: [
              { text: 'Context Extractor', link: '/agent-files#context-extractor' },
              { text: 'Impact Assessment', link: '/agent-files#impact-assessment' },
              { text: 'Bug Triage', link: '/agent-files#bug-triage' },
              { text: 'Orchestrator', link: '/agent-files#orchestrator' },
              { text: 'PM Agent', link: '/agent-files#pm-agent' },
              { text: 'Architect Agent', link: '/agent-files#architect-agent' },
              { text: 'Implementer Agent — TDD', link: '/agent-files#implementer-agent-—-tdd' },
              { text: 'Implementer Agent — Code First', link: '/agent-files#implementer-agent-—-code-first' },
              { text: 'Code Reviewer', link: '/agent-files#code-reviewer' },
              { text: 'Security Reviewer', link: '/agent-files#security-reviewer' },
              { text: 'Test Verifier', link: '/agent-files#test-verifier' },
              { text: 'QA Plan Agent', link: '/agent-files#qa-plan-agent' },
              { text: 'Release Planner', link: '/agent-files#release-planner' },
              { text: 'Documentation Agent', link: '/agent-files#documentation-agent' },
              { text: 'Retrospective Agent', link: '/agent-files#retrospective-agent' },
              { text: 'Improvement Advisor', link: '/agent-files#improvement-advisor' },
              { text: 'Dependency Audit', link: '/agent-files#dependency-audit' }
            ]
          },
          {
            text: 'Standalone — you run these',
            collapsed: false,
            items: [
              { text: 'Context Extractor', link: '/agents/context-extractor-agent' },
              { text: 'Bug Triage', link: '/agents/bug-triage-agent' },
              { text: 'Retrospective Agent', link: '/agents/retrospective-agent' },
              { text: 'Improvement Advisor', link: '/agents/improvement-advisor-agent' },
              { text: 'Dependency Audit', link: '/agents/dependency-audit-agent' }
            ]
          },
          {
            text: 'Pipeline — driven by the Orchestrator',
            collapsed: false,
            items: [
              { text: 'Orchestrator', link: '/agents/orchestrator-agent' },
              { text: 'Impact Assessment', link: '/agents/impact-assessment-agent' },
              { text: 'PM Agent', link: '/agents/pm-agent' },
              { text: 'Architect Agent', link: '/agents/architect-agent' },
              { text: 'Implementer Agent — TDD', link: '/agents/implementer-tdd-agent' },
              { text: 'Implementer Agent — Code First', link: '/agents/implementer-coder-agent' },
              { text: 'Code Reviewer', link: '/agents/code-reviewer-agent' },
              { text: 'Security Reviewer', link: '/agents/security-reviewer-agent' },
              { text: 'Test Verifier', link: '/agents/test-verifier-agent' },
              { text: 'QA Plan Agent', link: '/agents/qa-plan-agent' },
              { text: 'Release Planner', link: '/agents/release-planner-agent' },
              { text: 'Documentation Agent', link: '/agents/documentation-agent' }
            ]
          }
        ]
      },
      {
        text: 'Skills & MCP',
        collapsed: false,
        items: [
          { text: 'Overview', link: '/skills-mcp' },
          { text: 'Agent Contract', link: '/skills/agent-contract/SKILL' },
          { text: 'Analysis Discipline', link: '/skills/analysis-discipline/SKILL' },
          { text: 'Constraint Taxonomy', link: '/skills/constraint-taxonomy/SKILL' },
          { text: 'Contract Checklist', link: '/skills/contract-checklist/SKILL' },
          { text: 'Threat Model', link: '/skills/threat-model/SKILL' },
          { text: 'Migration Safety', link: '/skills/migration-safety/SKILL' },
          { text: 'Code Simplification', link: '/skills/code-simplification/SKILL' },
          { text: 'Artifact Bookkeeping', link: '/skills/artifact-bookkeeping/SKILL' },
          { text: 'Artifact Template', link: '/skills/artifact-template/SKILL' },
          { text: 'Coding Discipline', link: '/skills/coding-discipline/SKILL' },
          { text: 'Test Scope', link: '/skills/test-scope/SKILL' },
          { text: 'Changelog Rule', link: '/skills/changelog/SKILL' },
          { text: 'Secrets Access', link: '/skills/secrets-access/SKILL' },
          { text: 'Issue Text', link: '/skills/issue-text/SKILL' },
          { text: 'Issue Tracker Comment', link: '/skills/issue-tracker-comment/SKILL' },
          {
            text: 'Orchestrator skills',
            collapsed: true,
            items: [
              { text: 'Resume', link: '/skills/orchestrator-resume/SKILL' },
              { text: 'Run Choices', link: '/skills/orchestrator-run-choices/SKILL' },
              { text: 'Write-back', link: '/skills/orchestrator-writeback/SKILL' },
              { text: 'Layered Mode', link: '/skills/orchestrator-layered/SKILL' },
              { text: 'Close-out', link: '/skills/orchestrator-closeout/SKILL' },
              { text: 'Autonomy', link: '/skills/orchestrator-autonomy/SKILL' },
              { text: 'Autopilot', link: '/skills/orchestrator-autopilot/SKILL' },
              { text: 'Readiness', link: '/skills/orchestrator-readiness/SKILL' },
              { text: 'Review', link: '/skills/orchestrator-review/SKILL' },
              { text: 'Profiles', link: '/skills/orchestrator-profiles/SKILL' },
              { text: 'Repro Patch', link: '/skills/orchestrator-repro-patch/SKILL' },
              { text: 'QA Delivery', link: '/skills/orchestrator-qa-delivery/SKILL' }
            ]
          }
        ]
      },
      {
        text: 'Commands (Claude Code only)',
        collapsed: false,
        items: [
          { text: '/kairos:setup', link: '/commands/setup' },
          { text: '/kairos:view', link: '/commands/view' },
          { text: '/kairos:usage', link: '/commands/usage' },
          { text: '/kairos:dashboard', link: '/commands/dashboard' },
          { text: 'Dashboard guide', link: '/dashboard' }
        ]
      },
      {
        text: 'Layered Mode (optional)',
        collapsed: false,
        items: [
          {
            text: 'Layered Mode Files (copy)',
            link: '/agent-files-team',
            collapsed: true,
            items: [
              { text: 'Implementer Lead', link: '/agent-files-team#implementer-lead' },
              { text: 'Teammate Tests', link: '/agent-files-team#teammate-tests' },
              { text: 'Teammate Backend', link: '/agent-files-team#teammate-backend' },
              { text: 'Teammate Frontend', link: '/agent-files-team#teammate-frontend' },
              { text: 'Teammate Database', link: '/agent-files-team#teammate-database' }
            ]
          },
          { text: 'Implementer Lead', link: '/agents/team/implementer-lead-agent' },
          { text: 'Teammate Tests', link: '/agents/team/teammate-tests-agent' },
          { text: 'Teammate Backend', link: '/agents/team/teammate-backend-agent' },
          { text: 'Teammate Frontend', link: '/agents/team/teammate-frontend-agent' },
          { text: 'Teammate Database', link: '/agents/team/teammate-database-agent' }
        ]
      },
      {
        text: 'Development',
        items: [
          { text: 'Workflow', link: '/workflow' },
          { text: 'Agentic Loop', link: '/agentic-loop' },
          { text: 'Quality', link: '/metrics' }
        ]
      },
      {
        text: 'Project',
        items: [
          { text: 'Changelog', link: '/changelog' },
          { text: 'FAQ', link: '/faq' },
          { text: 'License & Support', link: '/license' }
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

    search: {
      provider: 'local'
    }
  }
})
