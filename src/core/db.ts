import { openDB } from 'idb'
import type { Course, Student, GroupProject, GroupResult, ID } from './types'

export const dbPromise = openDB('clasekit-db', 1, {
  upgrade(db) {
    db.createObjectStore('courses', { keyPath: 'id' })

    const students = db.createObjectStore('students', { keyPath: 'id' })
    students.createIndex('by_course', 'courseId')

    const projects = db.createObjectStore('projects', { keyPath: 'id' })
    projects.createIndex('by_course', 'courseId')

    const results = db.createObjectStore('results', { keyPath: 'id' })
    results.createIndex('by_project', 'projectId')
  },
})

// Utilidades
export async function clearStore(storeName: 'students' | 'projects' | 'results') {
  const db = await dbPromise
  await db.clear(storeName)
}

// Courses
export async function listCourses(): Promise<Course[]> {
  const db = await dbPromise
  return db.getAll('courses')
}
export async function putCourse(course: Course) {
  const db = await dbPromise
  await db.put('courses', course)
}
export async function getCourse(id: ID): Promise<Course | undefined> {
  const db = await dbPromise
  return db.get('courses', id)
}
export async function deleteCourse(id: ID) {
  const db = await dbPromise
  await db.delete('courses', id)
}

// Students
export async function listStudentsByCourse(courseId: ID): Promise<Student[]> {
  const db = await dbPromise
  return db.getAllFromIndex('students', 'by_course', courseId)
}
export async function putStudent(student: Student) {
  const db = await dbPromise
  await db.put('students', student)
}
export async function deleteStudent(id: ID) {
  const db = await dbPromise
  await db.delete('students', id)
}
export async function deleteStudentsByCourse(courseId: ID) {
  const db = await dbPromise
  const tx = db.transaction('students', 'readwrite')
  const index = tx.store.index('by_course')
  let cursor = await index.openCursor(courseId)
  while (cursor) {
    await cursor.delete()
    cursor = await cursor.continue()
  }
  await tx.done
}

// Projects
export async function listProjectsByCourse(courseId: ID): Promise<GroupProject[]> {
  const db = await dbPromise
  return db.getAllFromIndex('projects', 'by_course', courseId)
}
export async function putProject(project: GroupProject) {
  const db = await dbPromise
  await db.put('projects', project)
}
export async function getProject(id: ID): Promise<GroupProject | undefined> {
  const db = await dbPromise
  return db.get('projects', id)
}
export async function deleteProject(id: ID) {
  const db = await dbPromise
  await db.delete('projects', id)
}
export async function deleteProjectsByCourse(courseId: ID) {
  const db = await dbPromise
  const tx = db.transaction('projects', 'readwrite')
  const index = tx.store.index('by_course')
  let cursor = await index.openCursor(courseId)
  while (cursor) {
    await cursor.delete()
    cursor = await cursor.continue()
  }
  await tx.done
}

// Results
export async function listResultsByProject(projectId: ID): Promise<GroupResult[]> {
  const db = await dbPromise
  return db.getAllFromIndex('results', 'by_project', projectId)
}
export async function putResult(result: GroupResult) {
  const db = await dbPromise
  await db.put('results', result)
}

/** ✅ NUEVO: borrar un resultado específico */
export async function deleteResult(id: ID) {
  const db = await dbPromise
  await db.delete('results', id)
}

export async function deleteResultsByProject(projectId: ID) {
  const db = await dbPromise
  const tx = db.transaction('results', 'readwrite')
  const index = tx.store.index('by_project')
  let cursor = await index.openCursor(projectId)
  while (cursor) {
    await cursor.delete()
    cursor = await cursor.continue()
  }
  await tx.done
}

// Cascadas
export async function deleteProjectWithResults(projectId: ID) {
  await deleteResultsByProject(projectId)
  await deleteProject(projectId)
}

export async function deleteCourseCascade(courseId: ID) {
  const projects = await listProjectsByCourse(courseId)
  for (const p of projects) {
    await deleteResultsByProject(p.id)
  }
  await deleteProjectsByCourse(courseId)
  await deleteStudentsByCourse(courseId)
  await deleteCourse(courseId)
}
