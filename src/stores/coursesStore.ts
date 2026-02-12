import { defineStore } from 'pinia'
import type { Course } from '../core/types'
import { listCourses, putCourse } from '../core/db'

const nowIso = () => new Date().toISOString()
const newId = () => crypto.randomUUID()

export const useCoursesStore = defineStore('courses', {
  state: () => ({
    courses: [] as Course[],
    isLoaded: false,
  }),
  actions: {
    async load() {
      this.courses = (await listCourses()).sort((a,b) => b.createdAt.localeCompare(a.createdAt))
      this.isLoaded = true
    },
    async createCourse(name: string) {
      const course: Course = { id: newId(), name: name.trim(), createdAt: nowIso() }
      await putCourse(course)
      this.courses.unshift(course)
      return course.id
    },
  },
})
