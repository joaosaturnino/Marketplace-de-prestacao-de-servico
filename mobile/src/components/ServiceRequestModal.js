import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

const paymentMethods = ['PIX', 'BOLETO', 'CARTAO_CREDITO', 'CARTAO_DEBITO', 'DINHEIRO'];

export function ServiceRequestModal({
  visible,
  service,
  form,
  setForm,
  couponPreview,
  setCouponPreview,
  onValidateCoupon,
  onSubmit,
  onClose,
  styles: s,
  colors,
  formatMoney,
  formatPaymentLabel
}) {
  if (!service) return null;
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  function Field({ label, value, onChangeText, placeholder, multiline, keyboardType, autoCapitalize }) {
    return <View style={s.field}><Text style={s.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted} multiline={multiline} keyboardType={keyboardType} autoCapitalize={autoCapitalize} style={[s.input, multiline && s.textarea]} /></View>;
  }

  function Button({ children, onPress, variant = 'default' }) {
    return <Pressable onPress={onPress} style={({ pressed }) => [s.button, s[`button_${variant}`], pressed && s.pressed]}><Text style={[s.buttonText, s[`buttonText_${variant}`]]}>{children}</Text></Pressable>;
  }

  function Chip({ active, children, onPress }) {
    return <Pressable onPress={onPress} style={[s.chip, active && s.chipActive]}><Text style={[s.chipText, active && s.chipTextActive]}>{children}</Text></Pressable>;
  }

  function Info({ label, value }) {
    return <View style={s.info}><Text style={s.infoLabel}>{label}</Text><Text style={s.infoValue}>{value}</Text></View>;
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.modalBack}>
        <View style={s.modal}>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Text style={s.title}>Solicitar serviço</Text>
            <Text style={s.subtitle}>{service.title} - {formatMoney(service.price)}</Text>
            <Field label="Data e horário" value={form.scheduledAt} onChangeText={(value) => update('scheduledAt', value)} placeholder="2026-09-10 14:00" />
            <Field label="Endereço" value={form.address} onChangeText={(value) => update('address', value)} />
            <Field label="Observações" value={form.notes} onChangeText={(value) => update('notes', value)} multiline />
            <Field label="Cupom de desconto" value={form.couponCode} onChangeText={(value) => { update('couponCode', value.toUpperCase()); setCouponPreview(null); }} placeholder="BEMVINDO20" autoCapitalize="characters" />
            <Button variant="soft" onPress={onValidateCoupon}>Aplicar cupom</Button>
            {couponPreview ? <View style={s.callout}><Text style={s.calloutTitle}>{couponPreview.code} aplicado</Text><Text style={s.small}>{couponPreview.description}</Text><Info label="Desconto" value={formatMoney(couponPreview.discountAmount)} /><Info label="Total" value={formatMoney(couponPreview.totalAmount)} /></View> : null}
            <Text style={s.label}>Forma de pagamento</Text>
            <View style={s.chips}>{paymentMethods.map((method) => <Chip key={method} active={form.paymentMethod === method} onPress={() => update('paymentMethod', method)}>{formatPaymentLabel(method)}</Chip>)}</View>
            {form.paymentMethod.startsWith('CARTAO') ? <Text style={s.small}>Os dados do cartão serão informados no ambiente seguro do provedor de pagamento.</Text> : null}
            {form.paymentMethod === 'PIX' ? <Text style={s.small}>O código PIX e o status do pagamento ficam disponíveis nos detalhes da solicitação.</Text> : null}
            {form.paymentMethod === 'BOLETO' ? <Text style={s.small}>O boleto e a data de vencimento ficam disponíveis na aba Boletos.</Text> : null}
            {form.paymentMethod === 'DINHEIRO' ? <Text style={s.small}>O cliente paga diretamente ao prestador e a taxa entra no financeiro do prestador.</Text> : null}
            <View style={s.actions}><Button variant="ghost" onPress={onClose}>Fechar</Button><Button variant="primary" onPress={onSubmit}>Confirmar</Button></View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
