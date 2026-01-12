const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

interface RequestOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
}

async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const token = localStorage.getItem('token');
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Something went wrong');
  }

  return data;
}

export const authApi = {
  register: (email: string, password: string, name: string, role: string = 'student') =>
    request<{ user: User; token: string }>('/api/auth/register', {
      method: 'POST',
      body: { email, password, name, role },
    }),
  
  login: (email: string, password: string) =>
    request<{ user: User; token: string }>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    }),
  
  me: () => request<{ user: User }>('/api/auth/me'),
};

export const coursesApi = {
  getAll: (category?: string, search?: string) => {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (search) params.append('search', search);
    const query = params.toString() ? `?${params.toString()}` : '';
    return request<{ courses: Course[] }>(`/api/courses${query}`);
  },
  
  getById: (id: string) => request<{ course: Course }>(`/api/courses/${id}`),
  
  getCategories: () => request<{ categories: string[] }>('/api/courses/categories'),
  
  create: (course: Omit<Course, 'id' | 'created_at' | 'updated_at'>) =>
    request<{ course: Course }>('/api/courses', {
      method: 'POST',
      body: course,
    }),
  
  update: (id: string, course: Partial<Course>) =>
    request<{ course: Course }>(`/api/courses/${id}`, {
      method: 'PUT',
      body: course,
    }),
  
  delete: (id: string) =>
    request<{ message: string }>(`/api/courses/${id}`, {
      method: 'DELETE',
    }),
};

export const enrollmentsApi = {
  getMyCourses: () => request<{ enrollments: Enrollment[] }>('/api/enrollments/my-courses'),
  
  getAllEnrollments: () => request<{ enrollments: AdminEnrollment[] }>('/api/enrollments/admin/all'),
  
  purchase: (courseId: string) =>
    request<{ enrollment: Enrollment }>(`/api/enrollments/purchase/${courseId}`, {
      method: 'POST',
    }),
  
  checkEnrollment: (courseId: string) =>
    request<{ enrolled: boolean; enrollment?: Enrollment }>(`/api/enrollments/check/${courseId}`),
  
  updateStatus: (enrollmentId: string, status: string) =>
    request<{ message: string }>(`/api/enrollments/admin/${enrollmentId}/status`, {
      method: 'PUT',
      body: { payment_status: status },
    }),
};

export const paymentSettingsApi = {
  get: () => request<{ settings: PaymentSettings }>('/api/payment-settings'),
  
  update: (content: string) =>
    request<{ settings: PaymentSettings }>('/api/payment-settings', {
      method: 'PUT',
      body: { content },
    }),
};

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'student' | 'admin';
}

export interface Course {
  id: string;
  title: string;
  description: string;
  image_url: string;
  price: number;
  category: string;
  created_at: string;
  updated_at: string;
}

export interface Enrollment {
  id: string;
  user_id: string;
  course_id: string;
  payment_status: 'paid' | 'pending';
  purchased_at: string;
  title?: string;
  description?: string;
  image_url?: string;
  price?: number;
  category?: string;
}

export interface AdminEnrollment extends Enrollment {
  student_name: string;
  student_email: string;
  course_title: string;
  course_price: number;
}

export interface PaymentSettings {
  id: string;
  content: string;
  updated_at: string;
}
