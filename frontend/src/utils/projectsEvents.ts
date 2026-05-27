export const PROJECTS_CHANGED_EVENT = 'orsa:projects-changed'

export function notifyProjectsChanged(): void {
  window.dispatchEvent(new CustomEvent(PROJECTS_CHANGED_EVENT))
}
