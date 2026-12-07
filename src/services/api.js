import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
});

export const empresasService = {
  getAll: () => api.get('/empresas').then(r => r.data),
  create: (data) => api.post('/empresas', data).then(r => r.data),
  update: (id, data) => api.put(`/empresas/${id}`, data).then(r => r.data),
  remove: (id) => api.delete(`/empresas/${id}`),
};

export const contactosService = {
  getAll: () => api.get('/contactos').then(r => r.data),
  create: (data) => api.post('/contactos', data).then(r => r.data),
  update: (id, data) => api.put(`/contactos/${id}`, data).then(r => r.data),
  remove: (id) => api.delete(`/contactos/${id}`),
};

export const comunicacionesService = {
  getAll: () => api.get('/comunicaciones').then(r => r.data),
  create: (data) => api.post('/comunicaciones', data).then(r => r.data),
  remove: (id) => api.delete(`/comunicaciones/${id}`),
};

export const oportunidadesService = {
  getAll: () => api.get('/oportunidades').then(r => r.data),
  create: (data) => api.post('/oportunidades', data).then(r => r.data),
  update: (id, data) => api.put(`/oportunidades/${id}`, data).then(r => r.data),
  remove: (id) => api.delete(`/oportunidades/${id}`),
};

export const cotizacionesService = {
  getAll: () => api.get('/cotizaciones').then(r => r.data),
  create: (data) => api.post('/cotizaciones', data).then(r => r.data),
  remove: (id) => api.delete(`/cotizaciones/${id}`),
};

export const tareasService = {
  getAll: () => api.get('/tareas').then(r => r.data),
  create: (data) => api.post('/tareas', data).then(r => r.data),
  update: (id, data) => api.put(`/tareas/${id}`, data).then(r => r.data),
  remove: (id) => api.delete(`/tareas/${id}`),
};

export const usuariosService = {
  getAll: () => api.get('/usuarios').then(r => r.data),
  login: (email, password) => api.post('/usuarios/login', { email, password }).then(r => r.data),
  create: (data) => api.post('/usuarios', data).then(r => r.data),
  update: (id, data) => api.put(`/usuarios/${id}`, data).then(r => r.data),
  remove: (id) => api.delete(`/usuarios/${id}`),
};

export const seedService = {
  seed: () => api.post('/seed').then(r => r.data),
};

export default api;
