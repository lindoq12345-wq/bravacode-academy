export function mergeStudentProgress(local = {}, remote = {}, validLessonIds = []) {
  const valid = new Set(validLessonIds);
  const completed = [...new Set([
    ...(Array.isArray(remote.completed_lessons) ? remote.completed_lessons : []),
    ...(Array.isArray(local.completed_lessons) ? local.completed_lessons : []),
  ])].filter((id) => valid.has(id));

  const localDrafts = local.lesson_drafts && typeof local.lesson_drafts === 'object' ? local.lesson_drafts : {};
  const remoteDrafts = remote.lesson_drafts && typeof remote.lesson_drafts === 'object' ? remote.lesson_drafts : {};
  const drafts = {};
  for (const id of valid) {
    const localDraft = localDrafts[id];
    const remoteDraft = remoteDrafts[id];
    if (!localDraft && !remoteDraft) continue;
    if (!localDraft) { drafts[id] = remoteDraft; continue; }
    if (!remoteDraft) { drafts[id] = localDraft; continue; }
    const localTime = Date.parse(localDraft.updated_at || '') || 0;
    const remoteTime = Date.parse(remoteDraft.updated_at || '') || 0;
    const newest = localTime >= remoteTime ? localDraft : remoteDraft;
    const older = newest === localDraft ? remoteDraft : localDraft;
    drafts[id] = {
      ...older,
      ...newest,
      updated_at: new Date(Math.max(localTime, remoteTime)).toISOString(),
    };
  }
  return { completed_lessons: completed, lesson_drafts: drafts };
}

