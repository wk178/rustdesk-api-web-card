<template>
  <div class="card-page">
    <el-card class="box">
      <el-tabs v-model="tab">
        <el-tab-pane :label="tabs.register.name" name="register">
          <el-alert :title="tabs.register.content" type="info" :closable="false" class="notice" />
          <el-form label-width="90px">
            <el-form-item label="卡号">
              <el-input v-model="form.code" placeholder="RD-XXXX-XXXX-XXXX-XXXX" @blur="checkCard" />
              <div v-if="face" class="face">识别为：{{ face.label }} {{ face.type === 'time' ? face.days + ' 天' : face.type === 'permanent' ? '' : '+' + face.device_delta + ' 台' }}，兑换截止 {{ fmt(face.expires_at) }}</div>
            </el-form-item>
            <el-form-item label="用户名">
              <el-input v-model="form.username" placeholder="只能小写字母和数字，注册后不能改" @blur="checkUsername" />
              <div v-if="usernameTip" class="face">{{ usernameTip }}</div>
            </el-form-item>
            <el-form-item label="密码"><el-input v-model="form.password" type="password" show-password /></el-form-item>
            <el-form-item label="确认密码"><el-input v-model="form.confirm_password" type="password" show-password /></el-form-item>
            <el-form-item label="验证码">
              <el-input v-model="form.captcha" style="width:160px" />
              <img v-if="captcha.b64" :src="captcha.b64" class="captcha" @click="loadCaptcha" />
            </el-form-item>
            <el-button type="primary" :loading="loading" @click="doRegister">注册</el-button>
            <el-button @click="tab = 'query'">{{ tabs.query.name }}</el-button>
          </el-form>
        </el-tab-pane>

        <el-tab-pane :label="tabs.redeem.name" name="redeem">
          <el-alert :title="tabs.redeem.content" type="warning" :closable="false" class="notice" />
          <el-form label-width="90px">
            <el-form-item label="卡号">
              <el-input v-model="form.code" placeholder="RD-XXXX-XXXX-XXXX-XXXX" @blur="checkCard" />
              <div v-if="face" class="face">识别为：{{ face.label }} {{ face.type === 'time' ? face.days + ' 天' : face.type === 'permanent' ? '' : '+' + face.device_delta + ' 台' }}，兑换截止 {{ fmt(face.expires_at) }}，确认无误后再兑换</div>
            </el-form-item>
            <el-form-item label="用户名"><el-input v-model="form.username" placeholder="请输入账号用户名" /></el-form-item>
            <el-form-item label="账号密码"><el-input v-model="form.password" type="password" show-password /></el-form-item>
            <el-form-item label="验证码">
              <el-input v-model="form.captcha" style="width:160px" />
              <img v-if="captcha.b64" :src="captcha.b64" class="captcha" @click="loadCaptcha" />
            </el-form-item>
            <el-button type="primary" :loading="loading" @click="doRedeem">确认兑换</el-button>
          </el-form>
        </el-tab-pane>

        <el-tab-pane :label="tabs.buy.name" name="buy">
          <div class="buy-text">{{ tabs.buy.content }}</div>
          <div class="qr-grid">
            <figure v-for="qr in payQrs" :key="qr.id" class="qr-item">
              <div class="qr-channel">{{ channelLabel(qr.channel) }}</div>
              <img :src="payQrSrc(qr)" :alt="qr.name" class="qr" @click="previewQr = qr" />
              <figcaption>{{ qr.name }}</figcaption>
            </figure>
          </div>
          <div v-if="previewQr" class="qr-preview" @click="previewQr = null">
            <img :src="payQrSrc(previewQr)" :alt="previewQr.name" />
          </div>
        </el-tab-pane>

        <el-tab-pane :label="tabs.query.name" name="query">
          <el-alert type="info" :closable="false" class="notice" :title="tabs.query.content" />
          <el-form label-width="90px">
            <el-form-item label="卡号"><el-input v-model="form.code" placeholder="注册时用的卡号" /></el-form-item>
            <el-form-item label="用户名"><el-input v-model="form.username" /></el-form-item>
            <el-form-item label="密码"><el-input v-model="form.password" type="password" show-password /></el-form-item>
            <el-form-item label="验证码">
              <el-input v-model="form.captcha" style="width:160px" />
              <img v-if="captcha.b64" :src="captcha.b64" class="captcha" @click="loadCaptcha" />
            </el-form-item>
            <el-button type="primary" :loading="loading" @click="doQuery">查询</el-button>
          </el-form>
        </el-tab-pane>
        <el-tab-pane :label="tabs.announcement.name" name="announcement">
          <div class="announce">{{ tabs.announcement.content || '暂无公告' }}</div>
        </el-tab-pane>

      </el-tabs>

      <el-alert v-if="receipt" type="success" :closable="false" class="receipt">
        <div>{{ receipt.message }}</div>
        <div>用户名：{{ receipt.username }}；到期：{{ receipt.expire_at ? fmt(receipt.expire_at) : '永久有效' }}；设备上限：{{ receipt.device_limit === 0 ? '不限' : receipt.device_limit + ' 台' }}</div>
      </el-alert>
      <div class="back"><router-link to="/login">返回登录</router-link></div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { cardNotice, cardCaptcha, cardCheck, cardRegister, cardRedeem, cardQueryResult, cardUsernameCheck, cardPayQrs } from '@/api/card'

const tab = ref('register')
const loading = ref(false)
// 标签页名称/内容管理员后台可改；初始值为定版默认，接口返回后覆盖
const tabs = reactive({
  register: { name: '新用户注册', content: '' },
  redeem: { name: '老用户续期', content: '' },
  buy: { name: '卡密购买', content: '' },
  query: { name: '查询注册结果', content: '' },
  announcement: { name: '最新公告', content: '' },
})
const payQrs = ref([])
const channelLabel = c => ({ wechat: '微信', alipay: '支付宝', other: '其他' }[c] || c)
const previewQr = ref(null)
const payQrSrc = qr => window.location.origin + qr.image_url
const face = ref(null)
const receipt = ref(null)
const usernameTip = ref('')
const captcha = reactive({ id: '', b64: '' })
const form = reactive({ code: '', username: '', password: '', confirm_password: '', captcha: '' })

const fmt = ts => ts ? new Date(ts * 1000).toLocaleString() : '-'
async function loadCaptcha () {
  try {
    const res = await cardCaptcha()
    captcha.id = res.data.captcha.id
    captcha.b64 = res.data.captcha.b64
  } catch (e) { /* ignore */ }
}
async function checkCard () {
  face.value = null
  if (!form.code) return
  try {
    const res = await cardCheck({ code: form.code })
    face.value = res.data
  } catch (e) { ElMessage.error(e.message) }
}
async function checkUsername () {
  usernameTip.value = ''
  if (!form.username) return
  try {
    const res = await cardUsernameCheck(form.username.toLowerCase())
    usernameTip.value = res.data.exists ? '该用户名已被占用' : '该用户名可用'
  } catch (e) { /* ignore */ }
}
async function submit (fn) {
  loading.value = true
  receipt.value = null
  try {
    const res = await fn({ ...form, captcha_id: captcha.id })
    receipt.value = res.data
    ElMessage.success(res.data.message || '成功')
  } catch (e) {
    ElMessage.error(e.message)
  } finally {
    loading.value = false
    form.captcha = ''
    loadCaptcha()
  }
}
const doRegister = () => {
  if (form.password !== form.confirm_password) return ElMessage.error('两次密码不一致')
  submit(cardRegister)
}
const doRedeem = () => submit(cardRedeem)
const doQuery = () => submit(cardQueryResult)

onMounted(async () => {
  try {
    const res = await cardNotice()
    for (const t of res.data.tabs || []) {
      if (tabs[t.key]) { tabs[t.key].name = t.name; tabs[t.key].content = t.content }
    }
  } catch (e) { /* ignore */ }
  try {
    const res = await cardPayQrs()
    payQrs.value = res.data.list || []
  } catch (e) { /* 收款码取不到时不显示图片区、不报错 */ }
  loadCaptcha()
})
</script>

<style scoped>
.card-page { display:flex; justify-content:center; padding:32px 12px; }
.box { width:640px; max-width:100%; }
.notice { white-space:pre-line; margin-bottom:16px; }
.face { color:#67c23a; font-size:13px; margin-top:4px; }
.captcha { height:36px; margin-left:10px; vertical-align:middle; cursor:pointer; }
.receipt { margin-top:16px; white-space:pre-line; }
.back { margin-top:14px; text-align:right; }
.qr-grid { display:grid; grid-template-columns:1fr 1fr; gap:16px; margin-top:16px; }
.qr-item { margin:0; text-align:center; min-width:0; }
.qr-channel { font-weight:600; margin-bottom:8px; }
.qr-item figcaption { margin-top:6px; color:#606266; font-size:13px; }
.qr { width:100%; max-width:280px; border-radius:8px; cursor:pointer; }
.qr-preview { position:fixed; inset:0; background:rgba(0,0,0,.85); display:flex; align-items:center; justify-content:center; z-index:9999; cursor:pointer; }
.qr-preview img { width:100vw; max-height:100vh; object-fit:contain; }
.buy-text { white-space:pre-line; line-height:1.7; margin:8px 0; }
.announce { white-space:pre-line; line-height:1.8; }
</style>
