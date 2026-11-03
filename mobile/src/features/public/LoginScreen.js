import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Badge, Button, Card, Chip, Field, MobileMessage } from '../../components/ui';
import { isMobileAuthSubmittable } from '../../auth-validation.mjs';

export function LoginScreen({ authMode, setAuthMode, authRole, setAuthRole, auth, setAuth, twoFactorRequired, login, requestPasswordReset, loading, message, theme, setTheme, styles: s, demoAccessEnabled, demoAccounts }) {
  const [showPassword, setShowPassword] = useState(false);
  const update = (field, value) => setAuth((current) => ({ ...current, [field]: value }));
  const demo = (email, password) => {
    setAuthMode('login');
    setAuth((current) => ({ ...current, email, password }));
  };
  const canSubmit = isMobileAuthSubmittable({ mode: authMode, email: auth.email, password: auth.password, loading });

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.flex}>
      <ScrollView contentContainerStyle={s.authScroll} keyboardShouldPersistTaps="handled">
        <Card style={s.hero}>
          <View style={s.rowBetween}>
            <Badge tone="primary">Marketplace</Badge>
            <Button variant="ghost" onPress={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
              {theme === 'dark' ? '☀️ Claro' : '🌙 Escuro'}
            </Button>
          </View>
          <View style={s.mobileBrand}>
            <View style={s.brandMark}><Text style={s.brandMarkText}>PJ</Text><View style={s.brandAccent} /></View>
            <View style={s.fill}>
              <Text style={s.appName}>Pra Já</Text>
              <Text style={s.brandTagline}>Serviços certos, sem espera</Text>
            </View>
          </View>
          <Text style={s.heroTitle}>Tudo para contratar e trabalhar melhor.</Text>
          <Text style={s.muted}>Acesse sua conta ou cadastre-se para começar.</Text>
        </Card>

        <Card>
          <View style={s.segmented}>
            <Button variant={authMode === 'login' ? 'primary' : 'ghost'} style={s.segmentButton} onPress={() => setAuthMode('login')}>Entrar</Button>
            <Button variant={authMode === 'register' ? 'primary' : 'ghost'} style={s.segmentButton} onPress={() => setAuthMode('register')}>Cadastrar</Button>
          </View>
          {authMode === 'register' ? <View style={s.chips}><Chip active={authRole === 'CLIENTE'} onPress={() => setAuthRole('CLIENTE')}>Cliente</Chip><Chip active={authRole === 'PRESTADOR'} onPress={() => setAuthRole('PRESTADOR')}>Prestador</Chip></View> : null}
          {authMode === 'register' ? <Field label="Nome" value={auth.name} onChangeText={(value) => update('name', value)} placeholder="Ex.: João da Silva" autoCapitalize="words" /> : null}
          <Field label="Email" value={auth.email} onChangeText={(value) => update('email', value)} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} placeholder="seu@email.com" />
          <Field label="Senha" value={auth.password} onChangeText={(value) => update('password', value)} secureTextEntry={!showPassword} placeholder="Mínimo de 8 caracteres" action={<Pressable onPress={() => setShowPassword((current) => !current)}><Text style={s.linkText}>{showPassword ? 'Ocultar' : 'Mostrar'}</Text></Pressable>} />
          {authMode === 'login' && twoFactorRequired ? <Field label="Código do autenticador" value={auth.twoFactorCode} onChangeText={(value) => update('twoFactorCode', value.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" placeholder="000000" /> : null}
          {authMode === 'register' ? <Text style={s.small}>Use 8 caracteres com maiúscula, minúscula e número.</Text> : null}
          {authMode === 'register' ? <><Field label="Telefone" value={auth.phone} onChangeText={(value) => update('phone', value)} keyboardType="phone-pad" placeholder="(00) 00000-0000" /><View style={s.twoCols}><Field label="Cidade" value={auth.city} onChangeText={(value) => update('city', value)} placeholder="Sua cidade" /><Field label="UF" value={auth.state} onChangeText={(value) => update('state', value)} placeholder="SP" autoCapitalize="characters" /></View>{authRole === 'CLIENTE' ? <Field label="Endereço" value={auth.address} onChangeText={(value) => update('address', value)} placeholder="Rua, número e bairro" /> : null}{authRole === 'PRESTADOR' ? <Field label="Documento" value={auth.document} onChangeText={(value) => update('document', value)} keyboardType="number-pad" /> : null}{authRole === 'PRESTADOR' ? <Field label="Apresentação" value={auth.bio} onChangeText={(value) => update('bio', value)} multiline placeholder="Fale um pouco sobre seus serviços" /> : null}</> : null}
          {authMode === 'login' ? <Button variant="ghost" disabled={loading} onPress={requestPasswordReset}>Esqueci minha senha</Button> : null}
          <Button variant="primary" disabled={!canSubmit} onPress={login} style={{ marginTop: 8 }}>{loading ? 'Aguarde...' : authMode === 'login' ? 'Entrar' : 'Criar conta'}</Button>
        </Card>

        {demoAccessEnabled ? <Card><Text style={s.cardTitle}>Contas de teste</Text><View style={s.chips}><Button variant="soft" onPress={() => demo(demoAccounts.client.email, demoAccounts.client.password)}>Cliente</Button><Button variant="soft" onPress={() => demo(demoAccounts.provider.email, demoAccounts.provider.password)}>Prestador</Button><Button variant="soft" onPress={() => demo(demoAccounts.admin.email, demoAccounts.admin.password)}>Admin</Button></View></Card> : null}
        <MobileMessage message={message} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
