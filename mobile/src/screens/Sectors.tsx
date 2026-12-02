import React, { useEffect, useState, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
  Modal,
  Alert,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
  Platform,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { Feather } from '@expo/vector-icons';
import api from '../api/client';
import { ThemeContext } from '../contexts/ThemeContext';
import { AuthContext } from '../contexts/AuthContext';
import XmbBackground from '../components/XmbBackground';
import GlassCard from '../components/GlassCard';

export default function Sectors() {
  const [sectors, setSectors] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  // Estados do modal de criação/edição
  const [modalVisible, setModalVisible] = useState(false);
  const [editingSector, setEditingSector] = useState<any | null>(null);
  const [name, setName] = useState('');
  const [building, setBuilding] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const { isDark, colors } = useContext(ThemeContext);
  const { user } = useContext(AuthContext);

  const canManage = user?.role === 'technician' || user?.role === 'manager';

  const modalCardBg = isDark ? '#12161F' : '#F8FAFC';
  const fieldBg = isDark ? '#0A0D12' : '#FFFFFF';
  const backdropBg = isDark ? 'rgba(0, 0, 0, 0.78)' : 'rgba(15, 23, 42, 0.45)';

  async function loadSectors() {
    try {
      setError(false);
      const res = await api.get('/api/v1/sectors');
      setSectors(res.data);
    } catch (err) {
      console.error(err);
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadSectors();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadSectors();
  };

  function openCreateModal() {
    setEditingSector(null);
    setName('');
    setBuilding('');
    setDescription('');
    setModalVisible(true);
  }

  function openEditModal(sector: any) {
    setEditingSector(sector);
    setName(sector.name || '');
    setBuilding(sector.building || '');
    setDescription(sector.description || '');
    setModalVisible(true);
  }

  function closeModal() {
    Keyboard.dismiss();
    setModalVisible(false);
    setEditingSector(null);
  }

  async function handleSaveSector() {
    Keyboard.dismiss();

    if (!name.trim()) {
      Alert.alert('Atenção', 'O nome do setor é obrigatório.');
      return;
    }

    const payload = {
      sector: {
        name: name.trim(),
        building: building.trim(),
        description: description.trim(),
      },
    };

    try {
      setSubmitting(true);
      if (editingSector) {
        const res = await api.patch(`/api/v1/sectors/${editingSector.id}`, payload);
        setSectors((prev) =>
          prev.map((item) => (item.id === editingSector.id ? res.data : item))
        );
      } else {
        const res = await api.post('/api/v1/sectors', payload);
        setSectors((prev) => [res.data, ...prev]);
      }

      setName('');
      setBuilding('');
      setDescription('');
      setEditingSector(null);
      setModalVisible(false);
    } catch (err: any) {
      const msg =
        err.response?.data?.errors?.join('\n') ||
        err.response?.data?.error ||
        'Não foi possível salvar o setor.';
      Alert.alert('Erro', msg);
    } finally {
      setSubmitting(false);
    }
  }

  function handleDeleteSector(sector: any) {
    Alert.alert(
      'Excluir setor',
      `Deseja realmente excluir "${sector.name}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeletingId(sector.id);
              await api.delete(`/api/v1/sectors/${sector.id}`);
              setSectors((prev) => prev.filter((item) => item.id !== sector.id));
            } catch (err: any) {
              const msg =
                err.response?.data?.errors?.join('\n') ||
                err.response?.data?.error ||
                'Não foi possível excluir o setor.';
              Alert.alert('Erro', msg);
            } finally {
              setDeletingId(null);
            }
          },
        },
      ]
    );
  }

  const filteredSectors = sectors.filter((sector: any) => {
    const term = search.trim().toLowerCase();
    if (!term) return true;
    return (
      (sector.name || '').toLowerCase().includes(term) ||
      (sector.building || '').toLowerCase().includes(term) ||
      (sector.description || '').toLowerCase().includes(term)
    );
  });

  return (
    <XmbBackground>
      <ScrollView
        style={styles.container}
        contentContainerStyle={{ paddingBottom: 110 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accentSilver} />}
      >
        <View style={styles.topHeader}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Setores e Blocos</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Locais de atendimento e infraestrutura do campus.
            </Text>
          </View>

          {canManage && (
            <TouchableOpacity
              style={[styles.addBtn, { backgroundColor: fieldBg, borderColor: colors.border }]}
              onPress={openCreateModal}
            >
              <Feather name="plus" size={18} color={colors.accentSilver} />
              <Text style={[styles.addBtnText, { color: colors.accentSilver }]}>Novo</Text>
            </TouchableOpacity>
          )}
        </View>

        <TextInput
          style={[styles.searchInput, { backgroundColor: fieldBg, borderColor: colors.border, color: colors.textPrimary }]}
          placeholder="Buscar setor ou bloco..."
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />

        {loading ? (
          <ActivityIndicator size="large" color={colors.accentSilver} style={{ marginTop: 40 }} />
        ) : error ? (
          <View style={styles.emptyBox}>
            <Text style={{ color: colors.statusDanger, marginBottom: 12 }}>Erro ao carregar setores.</Text>
            <TouchableOpacity style={[styles.retryBtn, { borderColor: colors.border }]} onPress={loadSectors}>
              <Text style={{ color: colors.accentSilver, fontWeight: 'bold' }}>Tentar novamente</Text>
            </TouchableOpacity>
          </View>
        ) : filteredSectors.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>Nenhum setor encontrado.</Text>
        ) : (
          filteredSectors.map((sector: any) => (
            <GlassCard key={sector.id}>
              <View style={styles.cardBody}>
                <View style={styles.headerRow}>
                  <View style={styles.nameRow}>
                    <Feather name="map-pin" size={18} color={colors.accentSilver} style={{ marginRight: 8 }} />
                    <Text style={[styles.name, { color: colors.textPrimary }]}>{sector.name}</Text>
                  </View>
                  {sector.building ? (
                    <View style={[styles.buildingBadge, { borderColor: colors.border, backgroundColor: fieldBg }]}>
                      <Text style={[styles.buildingText, { color: colors.accentSilver }]}>{sector.building}</Text>
                    </View>
                  ) : null}
                </View>

                {sector.description ? (
                  <Text style={[styles.desc, { color: colors.textSecondary }]}>{sector.description}</Text>
                ) : null}

                {canManage && (
                  <View style={[styles.cardActions, { borderTopColor: colors.border }]}>
                    <TouchableOpacity
                      style={[styles.actionBtn, { backgroundColor: fieldBg, borderColor: colors.border }]}
                      onPress={() => openEditModal(sector)}
                    >
                      <Feather name="edit-2" size={14} color={colors.accentSilver} />
                      <Text style={[styles.actionText, { color: colors.textPrimary }]}>Editar</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.actionBtn, { backgroundColor: fieldBg, borderColor: colors.border }]}
                      onPress={() => handleDeleteSector(sector)}
                      disabled={deletingId === sector.id}
                    >
                      {deletingId === sector.id ? (
                        <ActivityIndicator size="small" color={colors.statusDanger} />
                      ) : (
                        <>
                          <Feather name="trash-2" size={14} color={colors.statusDanger} />
                          <Text style={[styles.actionText, { color: colors.statusDanger }]}>Excluir</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </GlassCard>
          ))
        )}
      </ScrollView>

      {/* Modal para criar ou editar setor */}
      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={closeModal}>
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={[styles.modalOverlay, { backgroundColor: backdropBg }]}>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              style={styles.keyboardWrapper}
            >
              <TouchableWithoutFeedback onPress={() => {}}>
                <View style={[styles.modalOuter, { borderColor: colors.border }]}>
                  <BlurView
                    intensity={isDark ? 45 : 85}
                    tint={isDark ? 'dark' : 'light'}
                    style={[styles.modalContent, { backgroundColor: modalCardBg }]}
                  >
                    <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                      <View style={styles.modalHeader}>
                        <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                          {editingSector ? 'Editar Setor' : 'Novo Setor'}
                        </Text>
                        <TouchableOpacity
                          onPress={closeModal}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                          <Feather name="x" size={22} color={colors.textSecondary} />
                        </TouchableOpacity>
                      </View>

                      <TextInput
                        style={[styles.input, { backgroundColor: fieldBg, borderColor: colors.border, color: colors.textPrimary }]}
                        placeholder="Nome do setor (ex: Laboratório de Redes)"
                        placeholderTextColor={colors.textMuted}
                        value={name}
                        onChangeText={setName}
                        returnKeyType="next"
                      />

                      <TextInput
                        style={[styles.input, { backgroundColor: fieldBg, borderColor: colors.border, color: colors.textPrimary }]}
                        placeholder="Bloco / Prédio (ex: Bloco A)"
                        placeholderTextColor={colors.textMuted}
                        value={building}
                        onChangeText={setBuilding}
                        returnKeyType="next"
                      />

                      <TextInput
                        style={[styles.input, styles.textArea, { backgroundColor: fieldBg, borderColor: colors.border, color: colors.textPrimary }]}
                        placeholder="Descrição ou localização detalhada..."
                        placeholderTextColor={colors.textMuted}
                        value={description}
                        onChangeText={setDescription}
                        multiline
                        numberOfLines={3}
                      />

                      <View style={styles.modalActions}>
                        <TouchableOpacity
                          style={[styles.hideKeyboardBtn, { backgroundColor: fieldBg, borderColor: colors.border }]}
                          onPress={Keyboard.dismiss}
                        >
                          <Feather name="chevron-down" size={18} color={colors.textSecondary} />
                          <Text style={[styles.hideKeyboardText, { color: colors.textSecondary }]}>Fechar teclado</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[
                            styles.submitBtn,
                            {
                              backgroundColor: colors.accentSilver,
                              borderColor: colors.border,
                              opacity: submitting ? 0.6 : 1,
                            },
                          ]}
                          onPress={handleSaveSector}
                          disabled={submitting}
                        >
                          {submitting ? (
                            <ActivityIndicator size="small" color={colors.background} />
                          ) : (
                            <Text style={[styles.submitBtnText, { color: colors.background }]}>
                              {editingSector ? 'Salvar Alterações' : 'Salvar Setor'}
                            </Text>
                          )}
                        </TouchableOpacity>
                      </View>
                    </ScrollView>
                  </BlurView>
                </View>
              </TouchableWithoutFeedback>
            </KeyboardAvoidingView>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </XmbBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  topHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 15 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 5 },
  subtitle: { fontSize: 14 },
  addBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, marginLeft: 10 },
  addBtnText: { fontSize: 13, fontWeight: 'bold', marginLeft: 4 },
  searchInput: { borderWidth: 1, borderRadius: 12, padding: 12, fontSize: 15, marginBottom: 16 },
  cardBody: { padding: 18 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  nameRow: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 },
  name: { fontSize: 17, fontWeight: 'bold', flexShrink: 1 },
  buildingBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, borderWidth: 1 },
  buildingText: { fontSize: 12, fontWeight: '600' },
  desc: { fontSize: 13, marginTop: 4 },
  cardActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 14, paddingTop: 12, borderTopWidth: 1 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1 },
  actionText: { fontSize: 12, fontWeight: '600' },
  emptyBox: { alignItems: 'center', marginTop: 30 },
  emptyText: { textAlign: 'center', marginTop: 30 },
  retryBtn: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 10, borderWidth: 1 },
  modalOverlay: { flex: 1, justifyContent: 'center', padding: 20 },
  keyboardWrapper: { width: '100%', maxHeight: '85%' },
  modalOuter: { borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
  modalContent: { padding: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: 'bold' },
  input: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 14, marginBottom: 12 },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  modalActions: { gap: 10, marginTop: 4 },
  hideKeyboardBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: 10, padding: 10, gap: 6 },
  hideKeyboardText: { fontSize: 13, fontWeight: '600' },
  submitBtn: { borderWidth: 1, borderRadius: 10, padding: 14, alignItems: 'center' },
  submitBtnText: { fontWeight: 'bold', fontSize: 15 },
});