<template>
  <div style="padding:16px">
    <el-card>
      <el-radio-group v-model="bucket" @change="load">
        <el-radio-button value="expired">已过期</el-radio-button>
        <el-radio-button value="7d">7 天内到期</el-radio-button>
        <el-radio-button value="30d">30 天内到期</el-radio-button>
      </el-radio-group>
      <el-table :data="list" style="margin-top:12px" @selection-change="rows => selected = rows">
        <el-table-column type="selection" width="45" />
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="username" label="用户名" />
        <el-table-column label="到期时间"><template #default="{ row }">{{ fmt(row.expire_at) }}</template></el-table-column>
        <el-table-column label="剩余"><template #default="{ row }">{{ remain(row.expire_at) }}</template></el-table-column>
        <el-table-column label="设备上限"><template #default="{ row }">{{ row.device_limit === 0 ? '不限' : row.device_limit + ' 台' }}</template></el-table-column>
        <el-table-column label="状态"><template #default="{ row }">{{ row.status === 1 ? '启用' : '停用' }}</template></el-table-column>
        <el-table-column label="操作">
          <template #default="{ row }"><el-button size="small" type="primary" @click="renew([row.id])">续费</el-button></template>
        </el-table-column>
      </el-table>
      <el-button style="margin-top:12px" type="primary" :disabled="!selected.length" @click="renew(selected.map(r => r.id))">批量续费</el-button>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { expiryWarnings, batchRenew } from '@/api/card'

const bucket = ref('7d')
const list = ref([])
const selected = ref([])
const fmt = ts => ts ? new Date(ts * 1000).toLocaleString() : '永久有效'
function remain (ts) {
  const diff = ts - Math.floor(Date.now() / 1000)
  const days = Math.ceil(Math.abs(diff) / 86400)
  return diff >= 0 ? `剩 ${days} 天` : `已过期 ${days} 天`
}
async function load () {
  const res = await expiryWarnings({ bucket: bucket.value })
  list.value = res.data.list || []
}
async function renew (ids) {
  const { value } = await ElMessageBox.prompt('续费天数', '续费', { inputValue: '30' })
  const days = parseInt(value)
  if (!days || days <= 0) return ElMessage.error('天数不正确')
  await batchRenew({ ids, days })
  ElMessage.success('续费成功')
  load()
}
onMounted(load)
</script>
