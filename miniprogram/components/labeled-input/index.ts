Component({
  properties: {
    label:       { type: String, value: '' },
    value:       { type: String, value: '' },
    unit:        { type: String, value: '' },
    placeholder: { type: String, value: '' },
    optional:    { type: Boolean, value: false },
    error:       { type: Boolean, value: false },
    errorMsg:    { type: String, value: '' },
  },
  methods: {
    onInput(e: WechatMiniprogram.Input) {
      this.triggerEvent('input', { value: e.detail.value });
    },
    onFocus() { this.triggerEvent('focus'); },
    onBlur()  { this.triggerEvent('blur');  },
  },
});
