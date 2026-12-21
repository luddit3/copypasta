export const CATEGORIES = {
  agents: {
    name: 'Agents',
    single: 'Agent',
    blurb: 'Subagent definitions: a role, a tool list and a system prompt you drop into your agents folder.',
  },
  skills: {
    name: 'Skills',
    single: 'Skill',
    blurb: 'Folders of instructions an agent loads on demand when a task matches. Usually a SKILL.md plus helper files.',
  },
  harness: {
    name: 'Harness',
    single: 'Harness',
    blurb: 'Everything around the model: CLAUDE.md and AGENTS.md files, hooks, permissions, MCP server configs and editor rules.',
  },
} as const

export type Category = keyof typeof CATEGORIES
export const isCategory = (s: string): s is Category => s in CATEGORIES

export const WORKS_WITH = ['Claude Code', 'Claude.ai', 'Codex', 'Cursor', 'Other'] as const
export const LICENSES = ['MIT', 'Apache-2.0', 'CC0', 'CC-BY-4.0'] as const
