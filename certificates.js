export function buildCertificateCourses(lessons, courseTracks) {
  const python = lessons.map((lesson) => lesson.id);
  const courses = [{id:'python', title:'Python para Engenharia de Software', hours:40, lessonIds:python}];
  for (const track of courseTracks) courses.push({id:'course-'+track.number, title:track.title, hours:track.hours, lessonIds:track.units.map((unit)=>unit.id)});
  courses.push({id:'full-program', title:'Formação em Engenharia de Software com IA', hours:480, lessonIds:[...python,...courseTracks.flatMap((track)=>track.units.map((unit)=>unit.id))]});
  return courses.map((course)=>({...course,lessonIds:[...new Set(course.lessonIds)]}));
}

export function completedUnitCount(requiredIds, completedIds) {
  const completed = new Set(Array.isArray(completedIds) ? completedIds : []);
  return requiredIds.filter((id)=>completed.has(id)).length;
}

export function isCertificateEligible(requiredIds, completedIds) {
  return requiredIds.length > 0 && completedUnitCount(requiredIds,completedIds) === requiredIds.length;
}
