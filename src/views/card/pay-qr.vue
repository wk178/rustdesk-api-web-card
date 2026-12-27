<template>
  <div style="padding:16px">
    <el-card shadow="hover">
      <template #header>
        <div class="head">
          <span>收款码（卡密购买页按渠道分组、排序升序展示启用的收款码）</span>
          <el-button type="primary" @click="openCreate">新增收款码</el-button>
        </div>
      </template>
      <el-table :data="list" v-loading="loading" border>
        <el-table-column prop="id" label="ID" align="center" width="70" />
        <el-table-column label="预览图" align="center" width="110">
          <template #default="{ row }">
            <el-image v-if="previews[row.id]" :src="previews[row.id]" :preview-src-list="[previews[row.id]]"
              fit="contain" class="thumb" />
            <span v-else class="muted">加载中…</span>
          </template>
        </el-table-column>
        <el-table-column prop="name" label="名称" align="center" min-width="140" />
        <el-table-column label="渠道" align="center" width="110">
          <template #default="{ row }">
            <el-tag :type="channelTagType(row.channel)">{{ channelText(row.channel) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="启用" align="center" width="90">
          <template #default="{ row }">
            <el-switch v-model="row.enabled" :loading="togglingId === row.id" @change="toggleEnabled(row)" />
          </template>
        </el-table-column>
        <el-table-column prop="sort" label="排序" align="center" width="80" />
        <el-table-column prop="remark" label="备注" align="center" min-width="140" show-overflow-tooltip />
        <el-table-column label="更新时间" align="center" min-width="170">
          <template #default="{ row }">{{ fmtTime(row.updated_at) }}</template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="160">
          <template #default="{ row }">
            <el-button type="primary" link @click="openEdit(row)">编辑</el-button>
            <el-button type="danger" link @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div v-if="total > pageSize" class="pager">
        <el-pagination background layout="prev, pager, next, total"
          v-model:current-page="page" :page-size="pageSize" :total="total" @current-change="load" />
      </div>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="form.id ? '编辑收款码' : '新增收款码'" width="520px">
      <el-form label-width="90px">
        <el-form-item label="名称">
          <el-input v-model="form.name" placeholder="如：微信收款码" />
        </el-form-item>
        <el-form-item label="渠道">
          <el-select v-model="form.channel" style="width:100%">
            <el-option label="微信" value="wechat" />
            <el-option label="支付宝" value="alipay" />
            <el-option label="其他" value="other" />
          </el-select>
        </el-form-item>
        <el-form-item label="启用">
          <el-switch v-model="form.enabled" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort" :min="0" />
          <span class="muted tip">数字越小越靠前</span>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" placeholder="可选" />
        </el-form-item>
        <el-form-item label="图片">
          <div>
            <input ref="fileInput" type="file" accept="image/png,image/jpeg,image/webp" @change="onPickImage" />
            <div class="muted tip">PNG / JPG / WebP，不超过 2MB{{ form.id ? '；不选图则不换图' : '' }}</div>
            <img v-if="formPreview" :src="formPreview" class="form-preview" alt="收款码预览" />
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="save">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onBeforeUnmount } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { payQrList, payQrCreate, payQrUpdate, payQrDelete, payQrImage } from '@/api/card'

const list = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = 50
const total = ref(0)
const previews = reactive({})
const togglingId = ref(null)

const dialogVisible = ref(false)
const saving = ref(false)
const fileInput = ref(null)
const formPreview = ref('')
const form = reactive({ id: null, name: '', channel: 'wechat', enabled: true, sort: 0, remark: '', image_data: '' })

const channelText = channel => ({ wechat: '微信', alipay: '支付宝', other: '其他' }[channel] || channel || '-')
const channelTagType = channel => ({ wechat: 'success', alipay: 'primary', other: 'info' }[channel] || 'info')
const fmtTime = v => {
  if (!v) return '-'
  return typeof v === 'number' ? new Date(v * 1000).toLocaleString() : v
}

function clearPreviews () {
  for (const id of Object.keys(previews)) {
    URL.revokeObjectURL(previews[id])
    delete previews[id]
  }
}

async function loadPreviews (rows) {
  clearPreviews()
  await Promise.all(rows.map(async row => {
    if (!row.image_url) return
    try {
      const blob = await payQrImage(row.image_url)
      previews[row.id] = URL.createObjectURL(blob)
    } catch (e) { /* 单张预览失败不阻塞列表 */ }
  }))
}

async function load () {
  loading.value = true
  try {
    const res = await payQrList({ page: page.value, page_size: pageSize })
    list.value = res.data.list || []
    total.value = res.data.total || 0
    loadPreviews(list.value)
  } catch (e) { /* request 拦截器已提示 */ } finally { loading.value = false }
}

async function toggleEnabled (row) {
  togglingId.value = row.id
  try {
    await payQrUpdate({
      id: row.id, name: row.name, channel: row.channel, enabled: row.enabled,
      sort: row.sort, remark: row.remark || '', image_data: '',
    })
    ElMessage.success(row.enabled ? '已启用' : '已停用')
  } catch (e) {
    row.enabled = !row.enabled
  } finally { togglingId.value = null }
}

function resetForm (row) {
  form.id = row?.id ?? null
  form.name = row?.name || ''
  form.channel = row?.channel || 'wechat'
  form.enabled = row ? !!row.enabled : true
  form.sort = row?.sort ?? 0
  form.remark = row?.remark || ''
  form.image_data = ''
  formPreview.value = row ? (previews[row.id] || '') : ''
  if (fileInput.value) fileInput.value.value = ''
}
function openCreate () { resetForm(null); dialogVisible.value = true }
function openEdit (row) { resetForm(row); dialogVisible.value = true }

function onPickImage (event) {
  const file = event.target.files?.[0]
  if (!file) return
  const okTypes = ['image/png', 'image/jpeg', 'image/webp']
  if (!okTypes.includes(file.type)) {
    ElMessage.error('只支持 PNG / JPG / WebP 图片，不支持 SVG 等其他格式')
    event.target.value = ''
    return
  }
  if (file.size > 2 * 1024 * 1024) {
    ElMessage.error('图片不能超过 2MB')
    event.target.value = ''
    return
  }
  const reader = new FileReader()
  reader.onload = () => {
    form.image_data = reader.result
    formPreview.value = reader.result
  }
  reader.readAsDataURL(file)
}

async function save () {
  if (!form.name.trim()) return ElMessage.error('请填写名称')
  if (!form.id && !form.image_data) return ElMessage.error('新增收款码必须选择图片')
  saving.value = true
  try {
    const data = {
      name: form.name.trim(), channel: form.channel, enabled: form.enabled,
      sort: form.sort ?? 0, remark: form.remark || '', image_data: form.image_data || '',
    }
    if (form.id) {
      await payQrUpdate({ id: form.id, ...data })
    } else {
      await payQrCreate(data)
    }
    ElMessage.success('已保存')
    dialogVisible.value = false
    load()
  } catch (e) { /* request 拦截器已提示 */ } finally { saving.value = false }
}

async function remove (row) {
  try {
    await ElMessageBox.confirm(`确定删除收款码「${row.name}」？删除后购买页不再展示。`, '删除收款码', { type: 'warning' })
  } catch (e) { return }
  try {
    await payQrDelete({ id: row.id })
    ElMessage.success('已删除')
    load()
  } catch (e) { /* request 拦截器已提示 */ }
}

onMounted(load)
onBeforeUnmount(clearPreviews)
</script>

<style scoped>
.head { display:flex; justify-content:space-between; align-items:center; }
.thumb { width:72px; height:72px; }
.muted { color:#909399; font-size:13px; }
.tip { margin-left:8px; }
.pager { margin-top:14px; display:flex; justify-content:flex-end; }
.form-preview { display:block; width:180px; max-width:100%; margin-top:10px; border-radius:8px; }
</style>
