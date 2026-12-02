/**
 * 用户管理页：ProTable 请求参数映射（查询 / 排序）、新增与编辑弹窗提交、
 * 校验失败拦截、行内删除二次确认（Poptip）及失败反馈。
 *
 * 网络隔离：vi.mock('@/api/system') 提供可控返回值；
 * ProTable / ReDialog / ProForm 用轻量 stub 替换，使用例可注入校验结果、
 * 捕获 request 并直接驱动弹窗按钮，避免依赖真实表格渲染时序。
 */
import { flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Message, Poptip } from 'view-ui-plus'
import UserPage from '@/views/system/user/index.vue'
import { createUser, deleteUser, getUserList, updateUser } from '@/api/system'
import type { PageResult, TableRequestParams } from '@/types/components'
import { mountWithPlugins } from '../../utils/mountWithPlugins'

vi.mock('@/api/system', () => ({
  getUserList: vi.fn(),
  createUser: vi.fn(),
  updateUser: vi.fn(),
  deleteUser: vi.fn(),
}))

/** 表格 request 的捕获类型（与页面 fetchPage 的对外签名一致） */
type PageRequest = (params: TableRequestParams) => Promise<PageResult<Record<string, unknown>>>

/** 当前 stub 表格捕获到的 request */
let capturedRequest: PageRequest | undefined
/** 弹窗表单校验结果（由用例改写以覆盖失败分支） */
let validateResult = true
/** reload 调用记录（页面在提交/删除成功后调用） */
const reloadMock = vi.fn(async () => undefined)

/** 行内操作插槽使用的行数据：mobile/email 缺省以覆盖 ?? '' 回填分支 */
const actionRow = { id: 2, username: 'zhangsan', nickname: '张三', status: 1 }

/** ProTable stub：捕获 request、暴露 reload、渲染 toolbar 与 actions 插槽 */
const StubProTable = defineComponent({
  name: 'ProTable',
  props: {
    columns: { type: Array, default: () => [] },
    request: { type: Function, required: true },
    searchSchema: { type: Array, default: () => [] },
    rowKey: { type: String, default: 'id' },
    pageSize: { type: Number, default: 10 },
    title: { type: String, default: '' },
    storageKey: { type: String, default: '' },
  },
  setup(props, { slots, expose }) {
    capturedRequest = props.request as PageRequest
    expose({ reload: reloadMock })
    return () =>
      h('div', { class: 'stub-pro-table' }, [
        h('div', { class: 'stub-toolbar' }, slots.toolbar?.()),
        h('div', { class: 'stub-actions' }, slots.actions?.({ row: actionRow })),
      ])
  },
})

/** ReDialog stub：把标题与 v-model 态透出，点确定触发 ok 事件 */
const StubReDialog = defineComponent({
  name: 'ReDialog',
  props: {
    modelValue: { type: Boolean, default: false },
    title: { type: String, default: '' },
    closeOnOk: { type: Boolean, default: true },
    maskClosable: { type: Boolean, default: true },
  },
  emits: ['update:modelValue', 'ok'],
  setup(_props, { slots, emit }) {
    return () =>
      h('div', { class: 'stub-dialog' }, [
        h('button', { class: 'stub-dialog-ok', onClick: () => emit('ok') }, '确定'),
        slots.default?.(),
      ])
  },
})

/** ProForm stub：只暴露 validate，校验结果由用例控制 */
const StubProForm = defineComponent({
  name: 'ProForm',
  props: {
    modelValue: { type: Object, default: () => ({}) },
    schema: { type: Array, default: () => [] },
    hideAction: { type: Boolean, default: false },
  },
  setup(_props, { expose }) {
    expose({ validate: () => Promise.resolve(validateResult) })
    return () => h('div', { class: 'stub-form' })
  },
})

/** 统一的响应包工厂 */
function ok<T>(data: T) {
  return { code: 200, message: 'ok', data }
}

async function mountPage() {
  return mountWithPlugins(UserPage, {
    stubs: { ProTable: StubProTable, ReDialog: StubReDialog, ProForm: StubProForm },
  })
}

/** 按文案找按钮 */
function findButton(wrapper: Awaited<ReturnType<typeof mountPage>>['wrapper'], text: string) {
  const button = wrapper.findAll('button').find(item => item.text() === text)
  if (!button) throw new Error(`未找到按钮：${text}`)
  return button
}

beforeEach(() => {
  capturedRequest = undefined
  validateResult = true
  vi.mocked(getUserList).mockResolvedValue(
    ok({ list: [], total: 0 }) as Awaited<ReturnType<typeof getUserList>>,
  )
  vi.mocked(createUser).mockResolvedValue(ok(13) as Awaited<ReturnType<typeof createUser>>)
  vi.mocked(updateUser).mockResolvedValue(ok(null) as Awaited<ReturnType<typeof updateUser>>)
  vi.mocked(deleteUser).mockResolvedValue(ok(null) as Awaited<ReturnType<typeof deleteUser>>)
})

describe('views / 用户管理 - 列表请求参数映射', () => {
  it('ProTable 透传的分页、查询与排序参数被映射为 UserQuery，非字符串/非数字降级为 undefined', async () => {
    await mountPage()
    expect(capturedRequest).toBeTypeOf('function')

    await capturedRequest!({
      page: 2,
      pageSize: 20,
      keyword: '张',
      status: 1,
      sortField: 'createdAt',
      sortOrder: 'desc',
    })
    expect(getUserList).toHaveBeenCalledWith({
      pageNum: 2,
      pageSize: 20,
      keyword: '张',
      status: 1,
      sortField: 'createdAt',
      sortOrder: 'desc',
    })

    await capturedRequest!({
      page: 1,
      pageSize: 10,
      keyword: 123,
      status: '1',
      sortField: 5,
      sortOrder: false,
    })
    expect(getUserList).toHaveBeenLastCalledWith({
      pageNum: 1,
      pageSize: 10,
      keyword: undefined,
      status: undefined,
      sortField: undefined,
      sortOrder: false,
    })
  })

  it('返回 ApiResponse 的 data 被原样作为列表结果', async () => {
    await mountPage()
    vi.mocked(getUserList).mockResolvedValue(
      ok({ list: [{ id: 1, username: 'admin' }], total: 1 }) as Awaited<
        ReturnType<typeof getUserList>
      >,
    )
    await expect(capturedRequest!({ page: 1, pageSize: 10 })).resolves.toEqual({
      list: [{ id: 1, username: 'admin' }],
      total: 1,
    })
  })
})

describe('views / 用户管理 - 新增与编辑弹窗', () => {
  it('点新增用户：清空表单打开弹窗，提交调用 createUser 并刷新列表', async () => {
    const success = vi.spyOn(Message, 'success').mockImplementation(() => ({}) as never)
    const { wrapper } = await mountPage()

    await findButton(wrapper, '新增用户').trigger('click')
    const dialog = wrapper.findComponent(StubReDialog)
    expect(dialog.props('title')).toBe('新增用户')
    expect(dialog.props('modelValue')).toBe(true)
    expect(wrapper.findComponent(StubProForm).props('modelValue')).toEqual({
      username: '',
      nickname: '',
      mobile: '',
      email: '',
      status: 0,
    })

    await wrapper.find('.stub-dialog-ok').trigger('click')
    await flushPromises()

    expect(createUser).toHaveBeenCalledWith({
      username: '',
      nickname: '',
      mobile: '',
      email: '',
      status: 0,
    })
    expect(updateUser).not.toHaveBeenCalled()
    expect(success).toHaveBeenCalledWith('新增成功')
    expect(reloadMock).toHaveBeenCalledWith(true)
    expect(wrapper.findComponent(StubReDialog).props('modelValue')).toBe(false)
  })

  it('点编辑：回填当前行（缺失字段补空串），提交调用 updateUser', async () => {
    const success = vi.spyOn(Message, 'success').mockImplementation(() => ({}) as never)
    const { wrapper } = await mountPage()

    await findButton(wrapper, '编辑').trigger('click')
    const dialog = wrapper.findComponent(StubReDialog)
    expect(dialog.props('title')).toBe('编辑用户')
    expect(wrapper.findComponent(StubProForm).props('modelValue')).toEqual({
      username: 'zhangsan',
      nickname: '张三',
      mobile: '',
      email: '',
      status: 1,
    })

    await wrapper.find('.stub-dialog-ok').trigger('click')
    await flushPromises()

    expect(updateUser).toHaveBeenCalledWith(2, {
      username: 'zhangsan',
      nickname: '张三',
      mobile: '',
      email: '',
      status: 1,
    })
    expect(createUser).not.toHaveBeenCalled()
    expect(success).toHaveBeenCalledWith('编辑成功')
  })

  it('表单校验失败：不发请求且弹窗保持打开', async () => {
    validateResult = false
    const { wrapper } = await mountPage()

    await findButton(wrapper, '新增用户').trigger('click')
    await wrapper.find('.stub-dialog-ok').trigger('click')
    await flushPromises()

    expect(createUser).not.toHaveBeenCalled()
    expect(wrapper.findComponent(StubReDialog).props('modelValue')).toBe(true)
  })

  it('提交异常：提示失败并复位提交态', async () => {
    vi.mocked(createUser).mockRejectedValue(new Error('网络错误'))
    const error = vi.spyOn(Message, 'error').mockImplementation(() => ({}) as never)
    const { wrapper } = await mountPage()

    await findButton(wrapper, '新增用户').trigger('click')
    await wrapper.find('.stub-dialog-ok').trigger('click')
    await flushPromises()

    expect(error).toHaveBeenCalledWith('提交失败，请稍后重试')
    expect(reloadMock).not.toHaveBeenCalled()
  })
})

describe('views / 用户管理 - 行内删除确认', () => {
  it('Poptip 确认后删除该行并按第一页刷新', async () => {
    const success = vi.spyOn(Message, 'success').mockImplementation(() => ({}) as never)
    const { wrapper } = await mountPage()

    wrapper.findComponent(Poptip).vm.$emit('on-ok')
    await flushPromises()

    expect(deleteUser).toHaveBeenCalledWith(2)
    expect(success).toHaveBeenCalledWith('删除成功')
    expect(reloadMock).toHaveBeenCalledWith(true)
  })

  it('删除失败：提示失败且不刷新列表', async () => {
    vi.mocked(deleteUser).mockRejectedValue(new Error('删除失败'))
    const error = vi.spyOn(Message, 'error').mockImplementation(() => ({}) as never)
    const { wrapper } = await mountPage()

    wrapper.findComponent(Poptip).vm.$emit('on-ok')
    await flushPromises()

    expect(error).toHaveBeenCalledWith('删除失败，请稍后重试')
    expect(reloadMock).not.toHaveBeenCalled()
  })
})
