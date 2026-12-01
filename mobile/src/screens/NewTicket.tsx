import React, { useState, useEffect, useContext, useCallback, useMemo, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Platform, KeyboardAvoidingView, ActivityIndicator } from 'react-native';
import api from '../api/client';
import { ThemeContext } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import XmbBackground from '../components/XmbBackground';
import CustomSelect from '../components/CustomSelect';
import PhotoPicker from '../components/PhotoPicker';
import { getApiErrorMessage } from '../utils/apiError';
import { confirmAction } from '../utils/confirm';
import { PickedPhoto, appendPhotos } from '../utils/photos';
import { DESCRIPTION_MAX, PRIORITY_OPTIONS, PriorityValue, TITLE_MAX, validateTicketForm } from '../utils/ticketForm';

interface Category { id: number; name: string; active?: boolean; }

export default function NewTicket({ navigation }: any) {
  const { colors } = useContext(ThemeContext);
  const { showToast } = useToast();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState(''); // <-- NOVO ESTADO
  const [priority, setPriority] = useState<PriorityValue>('media');
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState<string>('');
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [sending, setSending] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [loadingCategories, setLoadingCategories] = useState(true);
  const [categoriesError, setCategoriesError] = useState(false);
  const [touched, setTouched] = useState<{ title?: boolean; description?: boolean; location?: boolean }>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const submittedRef = useRef(false);

  const loadCategories = useCallback(async () => {
    setLoadingCategories(true); setCategoriesError(false);
    try {
      const res = await api.get('/api/v1/categories');
      setCategories((res.data || []).filter((c: Category) => c.active !== false));
    }
    catch (error) { setCategoriesError(true); } 
    finally { setLoadingCategories(false); }
  }, []);

  useEffect(() => { loadCategories(); }, [loadCategories]);

  const errors = useMemo(
    () => validateTicketForm({ title, description, categoryId }),
    [title, description, categoryId],
  );

  const showTitleError = (touched.title || submitAttempted) && errors.title;
  const showDescriptionError = (touched.description || submitAttempted) && errors.description;
  const showCategoryError = submitAttempted && errors.categoryId;
  const showLocationError = (touched.location || submitAttempted) && !location.trim();

  // Adicionado o location na verificação de "sujo"
  const isDirty = title.trim().length > 0 || description.trim().length > 0 || location.trim().length > 0 || photos.length > 0;

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e: any) => {
      if (submittedRef.current) return;
      if (sending) {
        e.preventDefault();
        return;
      }
      if (!isDirty) return;
      e.preventDefault();
      confirmAction({
        title: 'Descartar chamado?', message: 'O que você preencheu será perdido.', confirmText: 'Descartar', cancelText: 'Continuar editando', destructive: true,
      }).then((discard) => { if (discard) navigation.dispatch(e.data.action); });
    });
    return unsubscribe;
  }, [navigation, isDirty, sending]);

  async function handleCreate() {
    if (sending) return;
    setSubmitAttempted(true);
    
    if (Object.keys(errors).length > 0 || !location.trim()) {
      return showToast('Corrija os campos destacados.', 'error');
    }

    setSending(true); setUploadProgress(0);
    try {
      const formData = new FormData();
      formData.append('ticket[title]', title.trim());
      formData.append('ticket[description]', description.trim());
      formData.append('ticket[location]', location.trim()); // <-- ENVIANDO O LOCAL
      formData.append('ticket[priority]', priority);
      formData.append('ticket[category_id]', categoryId);

      await appendPhotos(formData, photos);

      await api.post('/api/v1/tickets', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (event) => { if (event.total) setUploadProgress(event.loaded / event.total); },
      });
      submittedRef.current = true;
      showToast('Chamado aberto com sucesso!', 'success');
      navigation.goBack();
    } catch (error) {
      showToast(getApiErrorMessage(error, 'Não foi possível abrir o chamado.'), 'error');
    } finally { setSending(false); }
  }

  const categoryOptions = categories.map(c => ({ label: c.name, value: String(c.id) }));

  const priorityColor = (value: PriorityValue) => {
    if (value === 'baixa') return colors.statusSuccess;
    if (value === 'media') return colors.statusInfo;
    if (value === 'alta') return colors.statusWarning;
    return colors.statusDanger;
  };
  const selectedPriority = PRIORITY_OPTIONS.find(p => p.value === priority);

  return (
    <XmbBackground>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 50 }} keyboardShouldPersistTaps="handled">
          
          <Text style={[styles.label, { color: colors.textPrimary }]}>Título do Problema</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.surface, borderColor: showTitleError ? colors.statusDanger : colors.border, color: colors.textPrimary }]}
            value={title} onChangeText={setTitle} onBlur={() => setTouched(t => ({ ...t, title: true }))}
            maxLength={TITLE_MAX} placeholder="Ex: Computador não liga" placeholderTextColor={colors.textMuted} returnKeyType="next"
          />
          <View style={styles.helperRow}>
            <Text style={[styles.errorText, { color: colors.statusDanger }]}>{showTitleError || ' '}</Text>
            <Text style={[styles.counter, { color: colors.textMuted }]}>{title.length}/{TITLE_MAX}</Text>
          </View>

          {/* NOVO CAMPO: LOCALIZAÇÃO */}
          <Text style={[styles.label, { color: colors.textPrimary }]}>Localização / Setor</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.surface, borderColor: showLocationError ? colors.statusDanger : colors.border, color: colors.textPrimary }]}
            value={location} onChangeText={setLocation} onBlur={() => setTouched(t => ({ ...t, location: true }))}
            placeholder="Ex: Bloco A, Sala 204, Laboratório 3" placeholderTextColor={colors.textMuted} returnKeyType="next"
          />
          <Text style={[styles.errorText, { color: colors.statusDanger, marginTop: 6, marginBottom: 10 }]}>{showLocationError ? 'Informe o local do problema.' : ' '}</Text>

          <Text style={[styles.label, { color: colors.textPrimary }]}>Descrição</Text>
          <TextInput
            style={[styles.input, styles.textArea, { backgroundColor: colors.surface, borderColor: showDescriptionError ? colors.statusDanger : colors.border, color: colors.textPrimary }]}
            value={description} onChangeText={setDescription} onBlur={() => setTouched(t => ({ ...t, description: true }))}
            maxLength={DESCRIPTION_MAX} multiline placeholder="Descreva o problema com detalhes..." placeholderTextColor={colors.textMuted}
          />
          <View style={styles.helperRow}>
            <Text style={[styles.errorText, { color: colors.statusDanger }]}>{showDescriptionError || ' '}</Text>
            <Text style={[styles.counter, { color: colors.textMuted }]}>{description.length}/{DESCRIPTION_MAX}</Text>
          </View>

          <Text style={[styles.label, { color: colors.textPrimary }]}>Categoria</Text>
          {loadingCategories ? (
            <ActivityIndicator color={colors.accentSilver} style={{ marginVertical: 14 }} />
          ) : categoriesError ? (
            <View style={[styles.stateBox, { borderColor: colors.statusDanger }]}>
              <Text style={{ color: colors.textSecondary, marginBottom: 10 }}>Não foi possível carregar as categorias.</Text>
              <TouchableOpacity onPress={loadCategories}><Text style={{ color: colors.accentSilver, fontWeight: 'bold' }}>Tentar novamente</Text></TouchableOpacity>
            </View>
          ) : categories.length === 0 ? (
            <View style={[styles.stateBox, { borderColor: colors.border }]}><Text style={{ color: colors.textSecondary }}>Nenhuma categoria disponível.</Text></View>
          ) : (
            <CustomSelect options={categoryOptions} selectedValue={categoryId} onValueChange={setCategoryId} placeholder="Selecione uma categoria" />
          )}
          <Text style={[styles.errorText, { color: colors.statusDanger, marginTop: 6 }]}>{showCategoryError || ' '}</Text>

          <Text style={[styles.label, { color: colors.textPrimary }]}>Prioridade</Text>
          <View style={styles.chipsRow}>
            {PRIORITY_OPTIONS.map(option => {
              const selected = option.value === priority;
              const color = priorityColor(option.value);
              return (
                <TouchableOpacity
                  key={option.value}
                  style={[styles.chip, { backgroundColor: selected ? `${color}25` : colors.surface, borderColor: selected ? color : colors.border }]}
                  onPress={() => setPriority(option.value)}
                >
                  <Text style={{ color: selected ? color : colors.textSecondary, fontWeight: selected ? 'bold' : '500', fontSize: 14 }}>{option.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {selectedPriority && <Text style={[styles.hint, { color: colors.textMuted }]}>{selectedPriority.hint}</Text>}

          <Text style={[styles.label, { color: colors.textPrimary }]}>Fotos do Problema (Opcional)</Text>
          <PhotoPicker photos={photos} onChange={setPhotos} disabled={sending} />

          {sending && photos.length > 0 && (
            <View style={styles.progressBox}>
              <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
                <View style={[styles.progressFill, { backgroundColor: colors.accentSilver, width: `${Math.round(uploadProgress * 100)}%` }]} />
              </View>
              <Text style={[styles.progressText, { color: colors.textMuted }]}>
                {uploadProgress >= 1 ? 'Finalizando...' : `Enviando fotos... ${Math.round(uploadProgress * 100)}%`}
              </Text>
            </View>
          )}

          <TouchableOpacity style={[styles.button, { backgroundColor: colors.accentSilver, opacity: sending ? 0.6 : 1 }]} onPress={handleCreate} disabled={sending}>
            {sending ? <ActivityIndicator color={colors.background} /> : <Text style={[styles.buttonText, { color: colors.background }]}>Abrir Chamado</Text>}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </XmbBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  label: { fontSize: 16, fontWeight: 'bold', marginBottom: 8, marginTop: 15 },
  input: { borderWidth: 1, borderRadius: 12, padding: 16, fontSize: 16 },
  textArea: { height: 120, textAlignVertical: 'top' },
  helperRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  errorText: { fontSize: 12, flex: 1, marginRight: 10 },
  counter: { fontSize: 12 },
  stateBox: { borderWidth: 1, borderRadius: 12, padding: 14 },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, marginRight: 8, marginBottom: 8 },
  hint: { fontSize: 13, marginTop: 2 },
  progressBox: { marginTop: 16 },
  progressTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: 6, borderRadius: 3 },
  progressText: { fontSize: 12, marginTop: 6, textAlign: 'center' },
  button: { padding: 18, borderRadius: 12, alignItems: 'center', marginTop: 30, marginBottom: 50, minHeight: 58, justifyContent: 'center' },
  buttonText: { fontSize: 18, fontWeight: 'bold' },
});