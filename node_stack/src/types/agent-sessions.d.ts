export type MaxAgentSessionSkillSourceAugmentation = never;

declare module "max/plugin-sdk/agent-sessions" {
  interface Skill {
    source: string;
  }
}
