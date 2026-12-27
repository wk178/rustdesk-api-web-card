<template>
  <div style="padding:16px">
    <el-card shadow="hover">
      <template #header>
        <span class="danger-title">{{ T('SystemReset') }}</span>
      </template>
      <el-alert type="error" :closable="false" show-icon
        :title="T('SystemResetWarning')" style="margin-bottom:16px" />
      <p class="desc">{{ T('SystemResetDesc') }}</p>
      <el-form label-width="110px" style="max-width:480px">
        <el-form-item :label="T('AdminPassword')">
          <el-input v-model="password" type="password" show-password
            :placeholder="T('AdminPasswordPlaceholder')" @keyup.enter="confirmReset" />
        </el-form-item>
        <el-form-item>
          <el-button type="danger" :loading="loading" @click="confirmReset">
            {{ T('SystemReset') }}
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { T } from '@/utils/i18n'
import { systemReset } from '@/api/system'
import { useUserStore } from '@/store/user'

const password = ref('')
const loading = ref(false)
const userStore = useUserStore()

const confirmReset = async () => {
  if (!password.value) return ElMessage.error(T('AdminPasswordPlaceholder'))
  try {
    await ElMessageBox.confirm(T('SystemResetConfirm'), T('SystemReset'), {
      type: 'error',
      confirmButtonText: T('SystemReset'),
      confirmButtonClass: 'el-button--danger',
    })
  } catch {
    return
  }
  loading.value = true
  try {
    const res = await systemReset({ password: password.value })
    const backup = res?.data?.backup || ''
    await ElMessageBox.alert(
      T('SystemResetDone') + (backup ? `\n${T('BackupFile')}: ${backup}` : ''),
      T('SystemReset'), { type: 'success' })
    userStore.logout()
    window.location.hash = '#/login'
    window.location.reload()
  } catch (e) {
    // 接口错误已由 request 拦截器提示
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.danger-title { color: var(--el-color-danger); font-weight: 600; }
.desc { color: var(--el-text-color-regular); line-height: 1.7; margin: 0 0 16px; }
</style>
