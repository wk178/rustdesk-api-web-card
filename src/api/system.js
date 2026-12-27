import request from '@/utils/request'

// 系统管理（baseURL=/api/admin）
export function systemReset (data) {
  return request({ url: '/system/reset', method: 'post', data })
}
