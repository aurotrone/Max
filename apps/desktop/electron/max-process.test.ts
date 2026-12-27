import { describe, expect, it } from 'vitest'

import { commandLineIsMaxRuntime } from './max-process'

// HX003: process identity comes from a whole argv TOKEN, never an argv substring.
describe('commandLineIsMaxRuntime (HX003 token matching)', () => {
  it('matches a real Max gateway command line', () => {
    expect(commandLineIsMaxRuntime('max\0gateway\0run')).toBe(true)
    expect(commandLineIsMaxRuntime('max gateway run')).toBe(true)
    expect(commandLineIsMaxRuntime('max --profile work gateway run')).toBe(true)
  })

  it('matches a Max launched by an interpreter (basename of a path token)', () => {
    expect(commandLineIsMaxRuntime('/venv/bin/python\0/venv/bin/max\0gateway\0run')).toBe(true)
    expect(commandLineIsMaxRuntime('C:\\Max\\max.exe gateway run')).toBe(true)
  })

  // The bug this replaces: a bare `.includes('max')` matched any of these.
  it('does NOT match an unrelated process whose path merely contains "max"', () => {
    expect(commandLineIsMaxRuntime('vim /home/user/max-notes.txt')).toBe(false)
    expect(commandLineIsMaxRuntime('/opt/maxbrew/bin/tool --run')).toBe(false)
    expect(commandLineIsMaxRuntime('node /srv/max-dashboard/server.js')).toBe(false)
    expect(commandLineIsMaxRuntime('cat ~/.max/config.yaml')).toBe(false)
  })

  // G2 (#150283): the real unmanaged-gateway launch is `python -m max_cli.main … gateway
  // run`, which the executable-basename-only matcher REJECTED — so findRunningGatewayProfiles
  // missed a live gateway at first launch / profile repair. Mirror the canonical Python matcher
  // (gateway.status.looks_like_gateway_command_line): recognize the module entry point, by argv
  // TOKENS not a substring, carrying the gateway subcommand.
  it('matches a module-launched gateway (python -m max_cli.main … gateway run)', () => {
    expect(commandLineIsMaxRuntime('python\0-m\0max_cli.main\0-p\0x\0gateway\0run')).toBe(true)
    expect(commandLineIsMaxRuntime('python -m max_cli.main -p x gateway run')).toBe(true)
    expect(commandLineIsMaxRuntime('/venv/bin/python /venv/lib/max_cli/main.py gateway run')).toBe(true)
    expect(commandLineIsMaxRuntime('python -m max_cli.main --profile work gateway run')).toBe(true)
  })

  it('does NOT match a module entry without the gateway subcommand, nor an unrelated max-tool path', () => {
    // A max_cli.main invocation that is not a gateway (e.g. `chat`) is not a running gateway.
    expect(commandLineIsMaxRuntime('python -m max_cli.main chat')).toBe(false)
    // HX003: no substring; an unrelated tool whose path contains "max" is never a runtime.
    expect(commandLineIsMaxRuntime('/opt/max-tool/foo gateway run')).toBe(false)
    // `-p gateway` is a profile value, not a subcommand.
    expect(commandLineIsMaxRuntime('python -m max_cli.main -p gateway chat')).toBe(false)
  })
})
