import { createRouter, createWebHashHistory } from 'vue-router';
import LabWorkspaceView from '@/views/LabWorkspaceView.vue';

// Use Hash Router for clean static GitHub Pages sub-path hosting
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      redirect: '/lab/aws',
    },
    {
      path: '/lab/:platform',
      name: 'lab',
      component: LabWorkspaceView,
      props: true,
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/lab/aws',
    },
  ],
});

export default router;
