// PreToolUse hook on AskUserQuestion: a question whose (Recommended) option is not listed first is refused, and the
// model asks it again in order. The rule is also written in the agents; this covers the calls that miss it.
// It only refuses, never answers: the person still answers every question. Anything unexpected lets the call through.
import fs from 'node:fs'

const marked = (option) => /\((recommended|consigliat[oa]|raccomandat[oa])\)/i.test(option?.label ?? '')

try {
  const input = JSON.parse(fs.readFileSync(0, 'utf8'))
  const questions = input.tool_name === 'AskUserQuestion' ? input.tool_input?.questions : null
  const wrong = []
  for (const q of Array.isArray(questions) ? questions : []) {
    // A multiSelect question may mark several options, so it has no single first one.
    if (q.multiSelect || !Array.isArray(q.options)) continue
    const at = q.options.flatMap((option, i) => (marked(option) ? [i] : []))
    if (at.length === 1 && at[0] > 0) wrong.push(`in the question "${q.question}" move the option "${q.options[at[0]].label}" to first place`)
  }
  if (wrong.length > 0) {
    console.log(JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: `KAIROS: the recommended option is listed first. Call AskUserQuestion again with the same questions, texts and options, and ${wrong.join('; ')}. Keep the same option marked (Recommended): do not move the label to another option.`,
      },
    }))
  }
} catch {
  // Fail open: a broken hook must never stop a question.
}
