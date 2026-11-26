import config from '../../config/site.json';
export const site = config;
export const base = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
export const href = (path = '') => `${base}${path.replace(/^\//, '')}`;
export const dateLabel = (date) => date.replaceAll('-', '.');
