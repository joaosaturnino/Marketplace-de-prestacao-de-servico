import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { MontserratText as Text, MontserratTextInput as TextInput } from './typography';

const paymentMethods = ['PIX', 'BOLETO', 'CARTAO_CREDITO', 'CARTAO_DEBITO', 'DINHEIRO'];

export function ServiceRequestModal({
  visible,
  service,
  form,
  setForm,
  couponPreview,
  setCouponPreview,
  onValidateCoupon,
  validatingCoupon = false,
  requesting = false,
  onSubmit,
  onClose,
  styles: s,
  colors,
  formatMoney,
  formatPaymentLabel
}) {
  if (!service) return null;
  const discountAmount = Number(couponPreview?.discountAmount || 0);
  const totalAmount = Number(couponPreview?.totalAmount ?? service.price);
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  function Field({ label, value, onChangeText, placeholder, multiline, keyboardType, autoCapitalize }) {
    return <View style={s.field}><Text style={s.label}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted} multiline={multiline} keyboardType={keyboardType} autoCapitalize={autoCapitalize} style={[s.input, multiline && s.textarea]} /></View>;
  }

  function Button({ children, onPress, variant = 'default', disabled = false }) {
    return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [s.button, s[`button_${variant}`], disabled && s.disabled, pressed && !disabled && s.pressed]}><Text style={[s.buttonText, s[`buttonText_${variant}`], disabled && s.disabledText]}>{children}</Text></Pressable>;
  }

  function Chip({ active, children, onPress }) {
    return <Pressable onPress={onPress} style={[s.chip, active && s.chipActive]}><Text style={[s.chipText, active && s.chipTextActive]}>{children}</Text></Pressable>;
  }

  function Info({ label, value }) {
    return <View style={s.info}><Text style={s.infoLabel}>{label}</Text><Text style={s.infoValue}>{value}</Text></View>;
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} accessibilityViewIsModal>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.modalBack}>
        <View style={s.modal}>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Text style={s.title}>Solicitar serviço</Text>
            <Text style={s.subtitle}>{service.title} - {formatMoney(service.price)}</Text>
            <Field label="Data e horário" value={form.scheduledAt} onChangeText={(value) => update('scheduledAt', value)} placeholder="2026-09-10 14:00" />
            <Text style={s.small}>O agendamento é opcional. Se informar um horário, ele será validado com a disponibilidade do prestador.</Text>
            <Field label="Endereço" value={form.address} onChangeText={(value) => update('address', value)} />
            <Field label="Observações" value={form.notes} onChangeText={(value) => update('notes', value)} multiline />
            <Field label="Cupom de desconto" value={form.couponCode} onChangeText={(value) => { update('couponCode', value.toUpperCase()); setCouponPreview(null); }} placeholder="BEMVINDO20" autoCapitalize="characters" />
            <Button variant="soft" disabled={validatingCoupon || !form.couponCode.trim()} onPress={onValidateCoupon}>{validatingCoupon ? 'Validando cupom...' : 'Aplicar cupom'}</Button>
            {couponPreview ? <View style={s.callout}><Text style={s.calloutTitle}>{couponPreview.code} aplicado</Text><Text style={s.small}>{couponPreview.description}</Text><Info label="Desconto" value={formatMoney(couponPreview.discountAmount)} /><Info label="Total" value={formatMoney(couponPreview.totalAmount)} /></View> : null}
            <View style={s.callout}>
              <Text style={s.calloutTitle}>Resumo do valor</Text>
              <Info label="Serviço" value={formatMoney(service.price)} />
              {discountAmount > 0 ? <Info label="Desconto" value={`- ${formatMoney(discountAmount)}`} /> : null}
              <Info label="Total do cliente" value={formatMoney(totalAmount)} />
              <Text style={s.small}>A taxa da plataforma é descontada do repasse do prestador e não é adicionada ao total do cliente.</Text>
            </View>
            <Text style={s.label}>Forma de pagamento</Text>
            <View style={s.chips}>{paymentMethods.map((method) => <Chip key={method} active={form.paymentMethod === method} onPress={() => update('paymentMethod', method)}>{formatPaymentLabel(method)}</Chip>)}</View>
            {form.paymentMethod.startsWith('CARTAO') ? <Text style={s.small}>Os dados do cartão serão informados no ambiente seguro do provedor de pagamento.</Text> : null}
            {form.paymentMethod === 'PIX' ? <Text style={s.small}>O código PIX e o status do pagamento ficam disponíveis nos detalhes da solicitação.</Text> : null}
            {form.paymentMethod === 'BOLETO' ? <Text style={s.small}>O boleto e a data de vencimento ficam disponíveis na aba Boletos.</Text> : null}
            {form.paymentMethod === 'DINHEIRO' ? <Text style={s.small}>O cliente paga diretamente ao prestador e a taxa entra no financeiro do prestador.</Text> : null}
            <View style={s.actions}><Button variant="ghost" onPress={onClose} disabled={requesting}>Fechar</Button><Button variant="primary" onPress={onSubmit} disabled={requesting}>{requesting ? 'Enviando...' : 'Confirmar solicitação'}</Button></View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
