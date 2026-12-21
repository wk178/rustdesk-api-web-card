import request from '@/utils/request'
import axios from 'axios'

// 后台卡密接口（baseURL=/api/admin）
export function cardGenerate (data) {
  return request({ url: '/card/generate', method: 'post', data })
}
export function cardList (params) {
  return request({ url: '/card/list', params })
}
export function cardStats () {
  return request({ url: '/card/stats' })
}
export function cardVoidBatch (data) {
  return request({ url: '/card/void-batch', method: 'post', data })
}
export function cardDeleteVoid (data) {
  return request({ url: '/card/delete-void', method: 'post', data })
}
export function dashboard () {
  return request({ url: '/card/dashboard' })
}
export function expiryWarnings (params) {
  return request({ url: '/card/expiry-warnings', params })
}
export function batchRenew (data) {
  return request({ url: '/card/batch-renew', method: 'post', data })
}
export function batchEnable (data) {
  return request({ url: '/card/batch-enable', method: 'post', data })
}
export function batchDisable (data) {
  return request({ url: '/card/batch-disable', method: 'post', data })
}
export function batchQuota (data) {
  return request({ url: '/card/batch-quota', method: 'post', data })
}
export function bindings (params) {
  return request({ url: '/card/bindings', params })
}
export function unbind (data) {
  return request({ url: '/card/unbind', method: 'post', data })
}
export function getAnnouncement () { return request({ url: '/card/announcement', method: 'get' }) }
export function saveAnnouncement (data) { return request({ url: '/card/announcement', method: 'post', data }) }
export function boundCounts () {
  return request({ url: '/card/bound-counts' })
}

// 客户公开接口（baseURL=/api，不带后台 token 拦截逻辑，统一处理 code/message）
const pub = axios.create({ baseURL: '/api', timeout: 30000 })
pub.interceptors.response.use(
  res => {
    if (res.data.code !== 0) return Promise.reject(new Error(res.data.message || '操作失败'))
    return res.data
  },
  err => Promise.reject(new Error(err.response?.data?.message || err.message || '网络错误')),
)
export function cardNotice () { return pub.get('/card/notice') }
export function cardCaptcha () { return pub.get('/card/captcha') }
export function cardUsernameCheck (username) { return pub.get('/card/username-check', { params: { username } }) }
export function cardCheck (data) { return pub.post('/card/check', data) }
export function cardRegister (data) { return pub.post('/card/register', data) }
export function cardRedeem (data) { return pub.post('/card/redeem', data) }
export function cardQueryResult (data) { return pub.post('/card/query-result', data) }
