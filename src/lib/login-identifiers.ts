export type LoginIdentifierType = "email" | "employeeId";

export type NormalizedLoginIdentifier = {
  type: LoginIdentifierType;
  value: string;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const employeeIdPattern = /^\d+$/;

export function getLoginIdentifierType(input: string): LoginIdentifierType {
  const value = input.trim();

  if (employeeIdPattern.test(value)) {
    return "employeeId";
  }

  return "email";
}

export function normalizeLoginIdentifier(
  input: string,
): NormalizedLoginIdentifier {
  const value = input.trim();

  if (employeeIdPattern.test(value)) {
    return { type: "employeeId", value };
  }

  const email = value.toLowerCase();
  if (!emailPattern.test(email)) {
    throw new Error("invalid-login-identifier");
  }

  return { type: "email", value: email };
}
