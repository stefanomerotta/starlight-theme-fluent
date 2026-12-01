export const fluentToggleChange = "fluent-toggle-change";

export interface FluentToggleChangeDetail {
  toggleId: string;
  checked: boolean;
}

export type FluentToggleChangeEvent = CustomEvent<FluentToggleChangeDetail>;

declare global {
  interface HTMLElementEventMap {
    [fluentToggleChange]: FluentToggleChangeEvent;
  }

  interface DocumentEventMap {
    [fluentToggleChange]: FluentToggleChangeEvent;
  }
}
