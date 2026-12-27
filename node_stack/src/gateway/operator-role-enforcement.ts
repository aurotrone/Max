import { isMaxIdProfileMember } from "./max-id/tunnel-principal.js";

type OperatorRoleConfig = {
  readonly gateway?: { readonly roles?: { readonly default?: string } };
};

export type OperatorRoleSubject = {
  profileId: string | undefined;
  maxIdMember: boolean;
};

export function isNamedOperatorRoleEnforcementEnabled(
  cfg: OperatorRoleConfig | undefined,
): boolean {
  return cfg?.gateway?.roles?.default !== undefined;
}

export function isOperatorRoleEnforcedFor(
  cfg: OperatorRoleConfig | undefined,
  subject: OperatorRoleSubject,
): boolean {
  return (
    isNamedOperatorRoleEnforcementEnabled(cfg) ||
    (cfg?.gateway?.roles !== undefined && subject.maxIdMember)
  );
}

export function operatorRoleSubject(
  profile:
    | {
        profileId?: string;
        id?: string;
        maxIdAccountIds?: readonly string[];
        invitePlaceholder?: boolean;
      }
    | undefined,
): OperatorRoleSubject {
  return {
    profileId: profile?.profileId ?? profile?.id,
    maxIdMember:
      profile?.invitePlaceholder === true ||
      isMaxIdProfileMember(profile?.maxIdAccountIds),
  };
}
