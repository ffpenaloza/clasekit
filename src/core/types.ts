export type ID = string

export interface Course {
  id: ID
  name: string
  createdAt: string
}

export interface Student {
  id: ID
  courseId: ID
  name: string
  createdAt: string
}

export type GroupMode = 'groupSize' | 'groupCount'

export interface GroupOptions {
  mode: GroupMode
  value: number
  shuffle: boolean
  seed?: string
}

export interface GroupProject {
  id: ID
  courseId: ID
  name: string
  options: GroupOptions
  createdAt: string
}

export interface GroupResult {
  id: ID
  projectId: ID
  seed: string
  groups: string[][]
  createdAt: string
}
