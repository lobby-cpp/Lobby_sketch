import { makeId } from './ids'

export type CustomBlockInputKey =
  | 'message'
  | 'targetScreenId'
  | 'variableName'
  | 'value'
  | 'conditionVariable'
  | 'conditionOperator'
  | 'conditionValue'
  | 'targetComponentId'

export type CustomBlockInputType = 'text' | 'number' | 'boolean' | 'component' | 'screen' | 'choice'

export const customBlockInputKeys: CustomBlockInputKey[] = ['message', 'targetScreenId', 'variableName', 'value', 'conditionVariable', 'conditionOperator', 'conditionValue', 'targetComponentId']

export interface CustomBlockInputDefinition {
  id: string
  key: CustomBlockInputKey
  label: string
  type: CustomBlockInputType
  defaultValue: string
  options?: string[]
}

export type CustomBlockActionType = 'message' | 'navigate' | 'set-variable' | 'condition' | 'set-text' | 'get-text' | 'set-visibility' | 'set-enabled'

export interface CustomLogicBlockDefinition {
  id: string
  name: string
  description: string
  actionType: CustomBlockActionType
  inputs: CustomBlockInputDefinition[]
}

export const customBlockActions: CustomBlockActionType[] = [
  'message', 'navigate', 'set-variable', 'condition',
  'set-text', 'get-text', 'set-visibility', 'set-enabled'
]

export const makeCustomBlockInputs = (actionType: CustomBlockActionType, valueType: CustomBlockInputType = 'text'): CustomBlockInputDefinition[] => {
  const input = (key: CustomBlockInputKey, label: string, type: CustomBlockInputType, defaultValue = '', options?: string[]): CustomBlockInputDefinition =>
    ({ id: 'input-' + key, key, label, type, defaultValue, ...(options ? { options } : {}) })
  switch (actionType) {
    case 'message': return [input('message', 'Message', 'text', 'Hello from my custom block')]
    case 'navigate': return [input('targetScreenId', 'Destination screen', 'screen')]
    case 'set-variable': return [input('variableName', 'Variable name', 'text', 'myVariable'), input('value', 'Value', valueType, valueType === 'number' ? '0' : valueType === 'boolean' ? 'true' : 'value')]
    case 'condition': return [
      input('conditionVariable', 'Variable', 'text', 'myVariable'),
      input('conditionOperator', 'Comparison', 'choice', 'equals', ['equals', 'not-equals', 'contains', 'is-empty', 'not-empty']),
      input('conditionValue', 'Compare with', 'text', 'value')
    ]
    case 'set-text': return [input('targetComponentId', 'Target component', 'component'), input('value', 'Text', 'text', 'New text')]
    case 'get-text': return [input('targetComponentId', 'Source component', 'component'), input('variableName', 'Store in variable', 'text', 'componentText')]
    case 'set-visibility': return [input('targetComponentId', 'Target component', 'component'), input('value', 'Visibility', 'choice', 'visible', ['visible', 'gone'])]
    case 'set-enabled': return [input('targetComponentId', 'Target component', 'component'), input('value', 'Enabled', 'boolean', 'true')]
    default: return []
  }
}

export const normalizeCustomBlocks = (items: unknown): CustomLogicBlockDefinition[] => Array.isArray(items)
  ? items.filter((item: any) => item && typeof item.id === 'string' && typeof item.name === 'string' && customBlockActions.includes(item.actionType))
      .map((item: any) => {
        const storedInputs = Array.isArray(item.inputs) ? item.inputs.filter((input: any) => input && customBlockInputKeys.includes(input.key) && typeof input.label === 'string') : []
        const inputs = storedInputs.length > 0
          ? storedInputs.map((input: any) => ({
              id: typeof input.id === 'string' ? input.id : makeId('input'),
              key: input.key as CustomBlockInputKey,
              label: input.label,
              type: (['text', 'number', 'boolean', 'component', 'screen', 'choice'].includes(input.type) ? input.type : 'text') as CustomBlockInputType,
              defaultValue: typeof input.defaultValue === 'string' ? input.defaultValue : '',
              options: Array.isArray(input.options) ? input.options.filter((option: unknown): option is string => typeof option === 'string') : undefined
            }))
          : makeCustomBlockInputs(item.actionType)
        return { id: item.id, name: item.name, description: typeof item.description === 'string' ? item.description : '', actionType: item.actionType, inputs }
      })
  : []
