<template>
  <div style="padding:16px">
    <el-row :gutter="12">
      <el-col :span="6"><el-card>卡密总数<div class="num">{{ stats.total ?? '-' }}</div></el-card></el-col>
      <el-col :span="6"><el-card>未使用<div class="num">{{ stats.unused ?? '-' }}</div></el-card></el-col>
      <el-col :span="6"><el-card>已使用<div class="num">{{ stats.used ?? '-' }}</div></el-card></el-col>
      <el-col :span="6"><el-card>已作废<div class="num">{{ stats.void ?? '-' }}</div></el-card></el-col>
    </el-row>

    <el-card style="margin-top:12px">
      <template #header>标签页文案（前台「卡密兑换中心」五个标签页的名称与内容，保存后立即生效）</template>
      <div class="hint">名称最多 20 字，内容最多 5000 字，纯文本、保留换行。名称或内容留空保存会自动恢复默认文案；最新公告内容留空则前台显示「暂无公告」。卡密购买页的微信/支付宝二维码图片不在此处修改。</div>
      <div v-for="tab in tabs" :key="tab.key" class="tab-edit">
        <div class="tab-edit-head">
          <el-input v-model="tab.name" :maxlength="20" show-word-limit style="width:260px" :placeholder="tab.default_name" />
          <el-button @click="restoreTab(tab)">恢复默认</el-button>
        </div>
        <el-input v-model="tab.content" type="textarea" :rows="6" :maxlength="5000" show-word-limit
          :placeholder="tab.key === 'announcement' ? '填写公告内容，留空则前台显示「暂无公告」' : '留空保存自动恢复默认文案'" />
      </div>
      <el-button type="primary" :loading="tabsLoading" @click="saveTabs">保存全部标签页文案</el-button>
    </el-card>

    <el-card style="margin-top:12px">
      <div class="toolbar">
        <el-input v-model="query.batch" placeholder="批次" style="width:150px" clearable />
        <el-input v-model="query.code" placeholder="卡号片段" style="width:150px" clearable />
        <el-select v-model="query.type" placeholder="类型" style="width:120px" clearable>
          <el-option label="时间卡" value="time" /><el-option label="扩容卡" value="device" />
        </el-select>
        <el-select v-model="query.status" placeholder="状态" style="width:120px" clearable>
          <el-option label="未使用" value="unused" /><el-option label="已使用" value="used" /><el-option label="已作废" value="void" />
        </el-select>
        <el-button type="primary" @click="load">查询</el-button>
        <el-button type="success" @click="genVisible = true">生成卡密</el-button>
        <el-button @click="exportUnused">导出未使用</el-button>
        <el-button type="warning" :disabled="!selected.length" @click="voidBatch">批量作废</el-button>
        <el-button type="danger" :disabled="!selected.length" @click="deleteVoid">删除已作废</el-button>
      </div>

      <el-table :data="list" @selection-change="rows => selected = rows">
        <el-table-column type="selection" width="45" />
        <el-table-column prop="code_masked" label="卡密" min-width="170" />
        <el-table-column prop="batch" label="批次" />
        <el-table-column label="类型/面额">
          <template #default="{ row }">{{ row.type === 'time' ? `时间卡 ${row.days} 天` : `扩容卡 +${row.device_delta} 台` }}</template>
        </el-table-column>
        <el-table-column label="状态">
          <template #default="{ row }">
            <el-tag :type="row.status === 'unused' ? 'success' : row.status === 'used' ? 'info' : 'danger'">
              {{ { unused: '未使用', used: '已使用', void: '已作废' }[row.status] }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="兑换截止"><template #default="{ row }">{{ fmt(row.expires_at) }}</template></el-table-column>
        <el-table-column label="兑换人"><template #default="{ row }">{{ row.username || (row.user_id || '-') }}</template></el-table-column>
        <el-table-column label="兑换时间"><template #default="{ row }">{{ row.used_at ? fmt(row.used_at) : '-' }}</template></el-table-column>
        <el-table-column prop="created_at" label="创建时间" />
      </el-table>
      <el-pagination style="margin-top:12px" layout="total, prev, pager, next" :total="total"
        :page-size="query.page_size" v-model:current-page="query.page" @current-change="load" />
    </el-card>

    <el-dialog v-model="genVisible" title="生成卡密" width="520px">
      <el-form label-width="110px">
        <el-form-item label="卡类型">
          <el-radio-group v-model="gen.type">
            <el-radio-button value="time">时间卡</el-radio-button>
            <el-radio-button value="device">扩容卡</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item :label="gen.type === 'time' ? '面额（天数）' : '面额（台数）'">
          <template v-if="gen.type === 'time'">
            <el-radio-group v-model="gen.days">
              <el-radio-button :value="30">30 天</el-radio-button>
              <el-radio-button :value="90">90 天</el-radio-button>
              <el-radio-button :value="180">180 天</el-radio-button>
              <el-radio-button :value="365">365 天</el-radio-button>
            </el-radio-group>
            <el-input-number v-model="gen.days" :min="1" style="margin-left:10px" /> 自定义
          </template>
          <template v-else>
            <el-radio-group v-model="gen.device_delta">
              <el-radio-button :value="5">+5 台</el-radio-button>
              <el-radio-button :value="10">+10 台</el-radio-button>
            </el-radio-group>
            <el-input-number v-model="gen.device_delta" :min="1" style="margin-left:10px" /> 自定义
          </template>
        </el-form-item>
        <el-form-item label="生成数量"><el-input-number v-model="gen.count" :min="1" :max="1000" /></el-form-item>
        <el-form-item label="批次备注"><el-input v-model="gen.batch" placeholder="如：闲鱼12月（不填自动生成批次号）" /></el-form-item>
        <el-form-item label="卡密有效期"><el-tag type="warning">180 天，过期作废</el-tag></el-form-item>
      </el-form>
      <div class="hint">生成后明文卡号只显示一次，请立即复制或导出保存；数据库只存哈希。</div>
      <template #footer>
        <el-button @click="genVisible = false">取消</el-button>
        <el-button type="primary" :loading="genLoading" @click="doGenerate">生成卡密</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="resultVisible" title="生成结果（明文只显示这一次）" width="560px">
      <div class="hint">批次 {{ result.batch }}，兑换截止 {{ fmt(result.expires_at) }}。关掉后后台查不到完整卡号。</div>
      <el-input type="textarea" :rows="10" :model-value="result.codes.join('\n')" readonly />
      <template #footer>
        <el-button @click="copyCodes">一键复制</el-button>
        <el-button @click="downloadCodes">导出 TXT</el-button>
        <el-button type="primary" @click="resultVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { cardList, cardStats, cardGenerate, cardVoidBatch, cardDeleteVoid, getCardTabs, saveCardTabs } from '@/api/card'
import { getToken } from '@/utils/auth'

const stats = ref({})
const list = ref([])
const total = ref(0)
const selected = ref([])
const query = reactive({ page: 1, page_size: 20, batch: '', code: '', type: '', status: '' })
const genVisible = ref(false)
const genLoading = ref(false)
const resultVisible = ref(false)
const result = reactive({ batch: '', codes: [], expires_at: 0 })
const gen = reactive({ type: 'time', days: 30, device_delta: 5, count: 10, batch: '', note: '' })
const fmt = ts => ts ? new Date(ts * 1000).toLocaleString() : '-'

async function load () {
  const [s, l] = await Promise.all([cardStats(), cardList(query)])
  stats.value = s.data || {}
  list.value = l.data.list || []
  total.value = l.data.total || 0
}
async function doGenerate () {
  genLoading.value = true
  try {
    const res = await cardGenerate(gen)
    Object.assign(result, res.data)
    genVisible.value = false
    resultVisible.value = true
    load()
  } finally { genLoading.value = false }
}
function copyCodes () {
  navigator.clipboard.writeText(result.codes.join('\n'))
  ElMessage.success('已复制')
}
function downloadCodes () {
  const head = `# 批次 ${result.batch} 兑换截止 ${fmt(result.expires_at)}\n`
  const blob = new Blob([head + result.codes.join('\n')], { type: 'text/plain' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `cards-${result.batch}.txt`
  a.click()
}
async function exportUnused () {
  const res = await fetch('/api/admin/card/export-unused', { headers: { 'api-token': getToken() } })
  const blob = await res.blob()
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'cards-unused.csv'
  a.click()
}
async function voidBatch () {
  await ElMessageBox.confirm(`作废选中的 ${selected.value.length} 张卡？已使用的不会被作废。`, '批量作废')
  await cardVoidBatch({ ids: selected.value.map(r => r.id) })
  load()
}
async function deleteVoid () {
  await ElMessageBox.confirm('删除选中的已作废卡？', '删除已作废')
  await cardDeleteVoid({ ids: selected.value.map(r => r.id) })
  load()
}
const tabs = ref([])
const tabsLoading = ref(false)
function restoreTab (tab) {
  tab.name = tab.default_name
  tab.content = tab.default_content
}
async function saveTabs () {
  tabsLoading.value = true
  try {
    const res = await saveCardTabs({ tabs: tabs.value.map(t => ({ key: t.key, name: t.name, content: t.content })) })
    tabs.value = res.data.tabs || tabs.value
    ElMessage.success('标签页文案已保存，前台立即生效')
  } finally { tabsLoading.value = false }
}
onMounted(async () => { load(); try { const r = await getCardTabs(); tabs.value = r.data.tabs || [] } catch (e) {} })
</script>

<style scoped>
.num { font-size:24px; font-weight:600; margin-top:6px; }
.toolbar { display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px; }
.hint { color:#909399; font-size:13px; margin-bottom:10px; }
.tab-edit { margin-bottom:16px; }
.tab-edit-head { display:flex; gap:8px; align-items:center; margin-bottom:8px; }
</style>
