export type BuiltInLogicEventTrigger =
  | 'onCreate' | 'onStart' | 'onRestart' | 'onResume' | 'onPause' | 'onStop'
  | 'onDestroy' | 'onBackPressed' | 'onClick' | 'onLongClick' | 'onTextChanged'
  | 'onCheckedChanged' | 'onTouch' | 'onFocusChange' | 'onKey' | 'onHover'
  | 'onScrollChange' | 'onItemSelected' | 'onItemClick' | 'onProgressChanged'
  | 'onRatingChanged' | 'onDateChanged' | 'onDatePickerChanged' | 'onTimeChanged'
  | 'onRefresh' | 'onTabSelected'

export type LogicEventTrigger = BuiltInLogicEventTrigger | (string & {})
