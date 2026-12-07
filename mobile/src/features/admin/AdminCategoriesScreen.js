import React, { useState } from 'react';
import { View } from 'react-native';
import { MontserratText as Text } from '../../components/typography';
import { Badge, Button, Card, Empty, Field, Title } from '../../components/ui';

const emptyForm = { name: '', description: '' };

export function AdminCategoriesScreen({ data, styles: s, signed, notice, loadData }) {
  const rows = data.categories || [];
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  const startEdit = (category) => {
    setEditingId(category.id);
    setForm({ name: category.name || '', description: category.description || '' });
  };

  const save = async () => {
    const name = form.name.trim();
    const description = form.description.trim();
    if (!name) return notice('Informe o nome da categoria.');
    if (name.length > 90) return notice('O nome deve ter no máximo 90 caracteres.');
    if (description.length > 255) return notice('A descrição deve ter no máximo 255 caracteres.');

    setSaving(true);
    try {
      const result = await signed(editingId ? `/categories/${editingId}` : '/categories', {
        method: editingId ? 'PATCH' : 'POST',
        body: { name, description }
      });
      notice(result.message || (editingId ? 'Categoria atualizada.' : 'Categoria criada.'));
      reset();
      await loadData();
    } catch (error) {
      notice(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={s.stack}>
      <Title title="Categorias" subtitle="Áreas utilizadas para organizar os serviços da plataforma." />
      <Card>
        <View style={s.cardHead}>
          <View style={s.fill}>
            <Text style={s.cardTitle}>{editingId ? 'Editar categoria' : 'Nova categoria'}</Text>
            <Text style={s.muted}>Use nomes claros para facilitar a busca dos clientes.</Text>
          </View>
          {editingId ? <Badge tone="primary">Edição</Badge> : null}
        </View>
        <Field label="Nome" value={form.name} onChangeText={(name) => setForm((current) => ({ ...current, name }))} placeholder="Ex.: Elétrica" />
        <Field label="Descrição" value={form.description} onChangeText={(description) => setForm((current) => ({ ...current, description }))} placeholder="Serviços incluídos nesta área" multiline />
        <View style={s.actions}>
          <Button variant="primary" disabled={saving} onPress={save}>{saving ? 'Salvando...' : editingId ? 'Salvar alterações' : 'Criar categoria'}</Button>
          {editingId ? <Button variant="soft" disabled={saving} onPress={reset}>Cancelar</Button> : null}
        </View>
      </Card>

      <View style={s.cardHead}>
        <Text style={s.sectionTitle}>Categorias cadastradas</Text>
        <Badge tone="neutral">{String(rows.length)}</Badge>
      </View>
      {rows.length ? rows.map((item) => (
        <Card key={item.id}>
          <Text style={s.cardTitle}>{item.name}</Text>
          <Text style={s.body}>{item.description || 'Sem descrição'}</Text>
          <Button variant="soft" onPress={() => startEdit(item)}>Editar</Button>
        </Card>
      )) : <Empty text="Nenhuma categoria cadastrada." />}
    </View>
  );
}
