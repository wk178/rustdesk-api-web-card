<template>
  <div>
    <el-card class="list-query" shadow="hover">
      <el-form inline label-width="80px">
        <el-form-item :label="T('Username')">
          <el-input v-model="listQuery.username"></el-input>
        </el-form-item>
        <el-form-item label="到期状态">
          <el-select v-model="listQuery.expire_status" clearable placeholder="全部" style="width:140px">
            <el-option label="已过期" value="expired" />
            <el-option label="7天内到期" value="7d" />
            <el-option label="30天内到期" value="30d" />
            <el-option label="永久有效" value="permanent" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button :disabled="!selected.length" @click="batchRenewRows">批量续费</el-button>
          <el-button :disabled="!selected.length" @click="batchStatusRows(true)">批量启用</el-button>
          <el-button :disabled="!selected.length" @click="batchStatusRows(false)">批量禁用</el-button>
          <el-button :disabled="!selected.length" @click="batchQuotaRows">批量配额</el-button>
          <el-button @click="exportUsers">导出用户</el-button>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handlerQuery">{{ T('Filter') }}</el-button>
          <el-button type="danger" @click="toAdd">{{ T('Add') }}</el-button>
          <el-button type="success" @click="toExport">{{ T('Export') }}</el-button>
        </el-form-item>
      </el-form>
    </el-card>
    <el-card class="list-body" shadow="hover">
      <el-table :data="listRes.list" v-loading="listRes.loading" border @selection-change="rows => selected = rows">
        <el-table-column type="selection" width="45" />
        <el-table-column prop="id" label="ID" align="center"></el-table-column>
        <el-table-column prop="username" :label="T('Username')" align="center"/>
        <el-table-column prop="email" :label="T('Email')" align="center"/>
        <el-table-column prop="nickname" :label="T('Nickname')" align="center"/>
        <el-table-column :label="T('Group')" align="center">
          <template #default="{row}">
            <span v-if="row.group_id"> <el-tag>{{ listRes.groups?.find(g => g.id === row.group_id)?.name }} </el-tag> </span>
            <span v-else> - </span>
          </template>
        </el-table-column>
        <el-table-column :label="T('Status')" align="center">
          <template #default="{row}">
            <el-tag v-if="row.manually_disabled" type="danger">已禁用</el-tag>
            <el-switch v-else v-model="row.status"
                       :active-value="ENABLE_STATUS"
                       :inactive-value="DISABLE_STATUS"
                       @change="changeStatus(row)"
            ></el-switch>
          </template>
        </el-table-column>
        <el-table-column label="到期时间" align="center" min-width="150">
          <template #default="{row}">{{ expireText(row.expire_at) }}</template>
        </el-table-column>
        <el-table-column label="设备上限" align="center" min-width="110">
          <template #default="{row}">已绑 {{ bound[row.id] || 0 }} / {{ row.device_limit === 0 ? '不限' : row.device_limit + ' 台' }}</template>
        </el-table-column>
        <el-table-column prop="remark" :label="T('Remark')" align="center"/>
        <el-table-column prop="created_at" :label="T('CreatedAt')" align="center"/>
        <el-table-column prop="updated_at" :label="T('UpdatedAt')" align="center"/>
        <el-table-column :label="T('Actions')" align="center" width="650">
          <template #default="{row}">
            <el-button @click="toTag(row)">{{ T('UserTags') }}</el-button>
            <el-button @click="toAddressBook(row)">{{ T('UserAddressBook') }}</el-button>
            <el-button @click="toEdit(row)">{{ T('Edit') }}</el-button>
            <el-button type="primary" @click="renewRow(row)">续费</el-button>
            <el-button @click="showBindings(row)">设备/解绑</el-button>
            <el-button type="warning" @click="changePass(row)">{{ T('ResetPassword') }}</el-button>
            <el-button v-if="row.manually_disabled" type="success" @click="toggleDisabled(row, false)">启用</el-button>
            <el-button v-else type="danger" plain :disabled="row.is_admin" @click="toggleDisabled(row, true)">禁用</el-button>
            <el-button type="danger" @click="remove(row)">{{ T('Delete') }}</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
    <el-card class="list-page" shadow="hover">
      <el-pagination background
                     layout="prev, pager, next, sizes, jumper"
                     :page-sizes="[10,20,50,100]"
                     v-model:page-size="listQuery.page_size"
                     v-model:current-page="listQuery.page"
                     :total="listRes.total">
      </el-pagination>
    </el-card>
  </div>
    <el-dialog v-model="bindVisible" title="设备绑定" width="640px">
      <el-table :data="bindList">
        <el-table-column prop="device_id" label="设备ID" />
        <el-table-column prop="device_uuid" label="UUID" show-overflow-tooltip />
        <el-table-column label="状态"><template #default="{row}">{{ {active:'已绑定',blocked:'超限限制',unbound:'已解绑'}[row.status] }}</template></el-table-column>
        <el-table-column label="最近出现"><template #default="{row}">{{ row.last_seen ? new Date(row.last_seen*1000).toLocaleString() : '-' }}</template></el-table-column>
        <el-table-column label="操作"><template #default="{row}"><el-button size="small" :disabled="row.status==='unbound'" @click="doUnbind(row)">解绑</el-button></template></el-table-column>
      </el-table>
    </el-dialog>
</template>

<script setup>
  import { useRepositories, useDel, useToEditOrAdd, useChangePwd } from '@/views/user/composables'
  import { T } from '@/utils/i18n'
  import { DISABLE_STATUS, ENABLE_STATUS } from '@/utils/common_options'
  import { update, setDisabled } from '@/api/user'
  import { ElMessageBox, ElMessage } from 'element-plus'
  import { onMounted, watch, ref } from 'vue'
  import { boundCounts, batchRenew, batchEnable, batchDisable, batchQuota, bindings, unbind } from '@/api/card'
  import { getToken } from '@/utils/auth'
  //列表
  const {
    listRes,
    listQuery,
    handlerQuery,
    getList,
    getGroups,
    toExport,
  } = useRepositories()

  onMounted(getGroups)

  onMounted(getList)
  const selected = ref([])
  const bound = ref({})
  const bindVisible = ref(false)
  const bindList = ref([])
  const loadBound = async () => { const r = await boundCounts().catch(() => null); if (r) bound.value = r.data || {} }
  onMounted(loadBound)
  watch(() => listRes.list, loadBound)
  const expireText = (ts) => {
    if (!ts) return '永久有效'
    const diff = ts - Math.floor(Date.now() / 1000)
    const days = Math.ceil(Math.abs(diff) / 86400)
    return new Date(ts * 1000).toLocaleString() + (diff >= 0 ? `（剩${days}天）` : `（已过期${days}天）`)
  }
  const askDays = async () => {
    const { value } = await ElMessageBox.prompt('续费天数', '续费', { inputValue: '30' }).catch(() => ({}))
    const days = parseInt(value)
    return days > 0 ? days : null
  }
  const renewRow = async (row) => { const days = await askDays(); if (!days) return; await batchRenew({ ids: [row.id], days }); ElMessage.success('续费成功'); getList(listQuery) }
  const batchRenewRows = async () => { const days = await askDays(); if (!days) return; await batchRenew({ ids: selected.value.map(r => r.id), days }); ElMessage.success('批量续费成功'); getList(listQuery) }
  const batchStatusRows = async (enable) => { await (enable ? batchEnable : batchDisable)({ ids: selected.value.map(r => r.id) }); ElMessage.success('操作成功'); getList(listQuery) }
  const batchQuotaRows = async () => {
    const { value } = await ElMessageBox.prompt('设备上限（0=不限）', '批量配额', { inputValue: '5' }).catch(() => ({}))
    const limit = parseInt(value); if (isNaN(limit) || limit < 0) return
    await batchQuota({ ids: selected.value.map(r => r.id), limit }); ElMessage.success('配额已更新'); getList(listQuery)
  }
  const exportUsers = async () => {
    const res = await fetch('/api/admin/card/export-users', { headers: { 'api-token': getToken() } })
    const blob = await res.blob(); const a = document.createElement('a')
    a.href = URL.createObjectURL(blob); a.download = 'users.csv'; a.click()
  }
  const showBindings = async (row) => { const r = await bindings({ user_id: row.id }); bindList.value = r.data.list || []; bindVisible.value = true }
  const doUnbind = async (row) => {
    try { await ElMessageBox.confirm('解绑将删除该绑定记录和该用户地址簿中这台设备的条目，名额立即释放；设备需重新登录才能再次绑定。确定解绑？', '解绑确认', { type: 'warning' }) } catch { return }
    await unbind({ id: row.id }); ElMessage.success('已解绑'); bindList.value = bindList.value.filter(r => r.id !== row.id); loadBound()
  }

  watch(() => listQuery.page, getList)
  watch(() => listQuery.page_size, handlerQuery)

  const { toEdit, toAdd, toAddressBook, toTag } = useToEditOrAdd()

  const { changePass } = useChangePwd()

  //删除
  const { del } = useDel()
  const remove = async (row) => {
    const res = await del(row.id)
    if (res) {
      getList(listQuery)
    }
  }

  const toggleDisabled = async (row, disabled) => {
    const text = disabled
      ? `禁用用户 ${row.username}？禁用后该用户不能登录，已登录将被踢下线，登录时提示违规限制。`
      : `启用用户 ${row.username}？启用后可正常登录。`
    try { await ElMessageBox.confirm(text, disabled ? '禁用确认' : '启用确认', { type: 'warning' }) } catch { return }
    await setDisabled({ id: row.id, disabled })
    ElMessage.success(disabled ? '已禁用' : '已启用')
    getList(listQuery)
  }
  const changeStatus = async (row) => {
    /*const confirm = await ElMessageBox.confirm(T('Confirm?', { param: T('Update') }), {
      confirmButtonText: T('Confirm'),
      cancelButtonText: T('Cancel'),
    }).catch(_ => false)
    if (!confirm) {
      return false
    }*/
    const res = await update(row).catch(_ => false)
    if (res) {
      ElMessage.success(T('OperationSuccess'))
      getList(listQuery)
    }
  }

</script>

<style scoped>
</style>
