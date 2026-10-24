export type Messages = Readonly<Record<string, string>>;
export function resolveMessage(messages: Messages, key: string, terminology: Messages = {}): string { return terminology[key] ?? messages[key] ?? key; }
