import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './core/guards';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Sign in · ByMap moderation',
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
  },
  {
    path: '',
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'queue' },
      {
        path: 'queue',
        title: 'Reports · ByMap moderation',
        loadComponent: () => import('./pages/queue/queue').then((m) => m.Queue),
      },
      {
        path: 'stats',
        title: 'Statistics · ByMap moderation',
        loadComponent: () => import('./pages/stats/stats').then((m) => m.Stats),
      },
      {
        path: 'audit-log',
        title: 'Audit log · ByMap moderation',
        canActivate: [adminGuard],
        loadComponent: () => import('./pages/audit-log/audit-log').then((m) => m.AuditLog),
      },
      {
        path: 'campaigns',
        title: 'Campaigns · ByMap moderation',
        canActivate: [adminGuard],
        loadComponent: () => import('./pages/campaigns/campaigns').then((m) => m.Campaigns),
      },
    ],
  },
  { path: '**', redirectTo: 'queue' },
];
