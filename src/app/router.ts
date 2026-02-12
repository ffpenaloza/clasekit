import { createRouter, createWebHistory } from 'vue-router'
import CoursesView from '../views/CoursesView.vue'
import CourseView from '../views/CourseView.vue'
import ProjectView from '../views/ProjectView.vue'
import ProjectsView from '../views/ProjectsView.vue'
import NotFoundView from '../views/NotFoundView.vue'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/cursos' },
    { path: '/cursos', component: CoursesView, meta: { title: 'Cursos' } },
    { path: '/cursos/:courseId', component: CourseView, props: true },
    { path: '/proyectos', component: ProjectsView, meta: { title: 'Generador de grupos' } },
    { path: '/proyectos/:projectId', component: ProjectView, props: true },
    { path: '/:pathMatch(.*)*', component: NotFoundView },
  ],
})
