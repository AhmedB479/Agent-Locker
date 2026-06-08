import { ViewState } from '../types';

/** Contract Core depends on for pushing state to the UI layer (implemented by AgentLockerViewProvider). */
export interface ViewProvider {
  postState(state: ViewState): void;
}
