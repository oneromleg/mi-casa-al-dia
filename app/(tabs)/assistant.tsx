import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { FunctionsHttpError } from '@supabase/supabase-js';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../src/components/UI';
import { supabase } from '../../src/src/lib/supabase';
import { RewardedAd, RewardedAdEventType, TestIds } from 'react-native-google-mobile-ads';

const REWARDED_AD_UNIT_ID = __DEV__
  ? TestIds.REWARDED
  : 'ca-app-pub-2522338035811371/6069815670';


type ChatMessage = {
  id: number;
  role: 'user' | 'assistant';
  text: string;
};

export default function AssistantScreen() {
  const colors = useTheme();
  const { t, i18n } = useTranslation();
  const [isLoading, setIsLoading] = React.useState(false);
  const [input, setInput] = React.useState('');
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [extraQueries, setExtraQueries] = React.useState(0);
  const [isRewardedLoaded, setIsRewardedLoaded] = React.useState(false);
  const rewardedAdRef = React.useRef<RewardedAd | null>(null);
  const [pendingRequest, setPendingRequest] = React.useState<{ prompt: string; reward: boolean } | null>(null);
  const [freeQueryUsed, setFreeQueryUsed] = React.useState(false);
  const nextMessageId = React.useRef(1);
  const scrollViewRef = React.useRef<React.ElementRef<typeof ScrollView> | null>(null);
  const options = [
    { label: t('assistant.suggestions.cleaning'), prompt: 'Crea un calendario semanal de limpieza para un piso de 2 habitaciones.' },
    { label: t('assistant.suggestions.shopping'), prompt: 'Genera una lista de compra semanal para una familia de 4 personas.' },
    { label: t('assistant.suggestions.maintenance'), prompt: 'Propón un plan de mantenimiento mensual para una casa.' },
    { label: t('assistant.suggestions.energy'), prompt: 'Dame 5 consejos prácticos para ahorrar energía en casa.' },
    { label: t('assistant.suggestions.oilStain'), prompt: '¿Cómo limpiar una mancha de aceite?' },
    { label: t('assistant.suggestions.electricityBill'), prompt: 'Dame ideas para ahorrar en la factura de la luz.' },
    { label: t('assistant.suggestions.pantry'), prompt: '¿Cómo puedo organizar mejor la despensa?' },
  ];

  React.useEffect(() => {
    const rewarded = RewardedAd.createForAdRequest(REWARDED_AD_UNIT_ID, {
      requestNonPersonalizedAdsOnly: true,
    });
    rewardedAdRef.current = rewarded;

    const unsubscribeLoaded = rewarded.addAdEventListener(RewardedAdEventType.LOADED, () => {
      setIsRewardedLoaded(true);
    });

    const unsubscribeEarned = rewarded.addAdEventListener(
      RewardedAdEventType.EARNED_REWARD,
      (reward) => {
        console.log('User earned reward of ', reward);
        setExtraQueries((prev) => prev + 1);
        setMessages((current) => [
          ...current,
          {
            id: Date.now(),
            role: 'assistant',
            text: t('assistant.rewardEarnedMessage'),
          },
        ]);

        setPendingRequest((current) => (current ? { ...current, reward: true } : current));
      },
    );

    rewarded.load();

    return () => {
      unsubscribeLoaded();
      unsubscribeEarned();
    };
  }, [t]);

  const showRewardedAd = () => {
    if (rewardedAdRef.current && isRewardedLoaded) {
      rewardedAdRef.current.show();
      setIsRewardedLoaded(false);
      rewardedAdRef.current.load();
    } else {
      setErrorMessage(t('assistant.errors.adNotReady'));
    }
  };

  const handleAskAI = React.useCallback(async (userPrompt: string, bypassLimit = false) => {
    const prompt = userPrompt.trim();
    if (isLoading || !prompt) return;

    if (!bypassLimit) {
      const userMessagesCount = messages.filter((m) => m.role === 'user').length;
      const hasFreeQueryAvailable = userMessagesCount === 0 && !freeQueryUsed;
      const hasExtraAvailable = extraQueries > 0;

      if (!hasFreeQueryAvailable && !hasExtraAvailable) {
        setPendingRequest({ prompt, reward: false });
        if (rewardedAdRef.current && isRewardedLoaded) {
          rewardedAdRef.current.show();
          setIsRewardedLoaded(false);
          rewardedAdRef.current.load();
        } else {
          setErrorMessage(t('assistant.errors.adNotReady') || 'Ad not ready yet. Please try again.');
          rewardedAdRef.current?.load();
        }
        return;
      }
    }

    if (messages.filter((m) => m.role === 'user').length === 0) {
      setFreeQueryUsed(true);
    } else if (extraQueries > 0 && bypassLimit) {
      setExtraQueries((prev) => Math.max(0, prev - 1));
    }

    const userMessage: ChatMessage = {
      id: nextMessageId.current++,
      role: 'user',
      text: prompt,
    };
    setMessages((current) => [...current, userMessage]);
    setInput('');
    setIsLoading(true);
    setErrorMessage(null);

    try {
      console.log('Calling Supabase function generate-home-helper');
      const { data, error } = await supabase.functions.invoke('generate-home-helper', {
        body: { prompt, language: i18n.language },
      });
      console.log('Supabase function generate-home-helper response:', { data, error });
      if (error) {
        console.error('generate-home-helper failed:', error);
        if (error instanceof FunctionsHttpError) {
          const responseBody = await error.context.clone().text();
          console.error('generate-home-helper HTTP error:', error.context.status, responseBody);
        }
        setErrorMessage(t('assistant.errors.response'));
        return;
      }
      if (typeof data?.result !== 'string') {
        console.error('generate-home-helper returned no result:', data);
        setErrorMessage(t('assistant.errors.invalidResponse'));
        return;
      }

      const assistantMessage: ChatMessage = {
        id: nextMessageId.current++,
        role: 'assistant',
        text: data.result,
      };
      setMessages((current) => [...current, assistantMessage]);
    } catch (error) {
      console.error('Could not reach generate-home-helper:', error);
      setErrorMessage(t('assistant.errors.connection'));
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, messages, freeQueryUsed, extraQueries, t, i18n.language, isRewardedLoaded]);

  const processedRequestRef = React.useRef<{ prompt: string; reward: boolean } | null>(null);

  React.useEffect(() => {
    if (!pendingRequest || !pendingRequest.reward) return;
    if (processedRequestRef.current === pendingRequest) return;
    processedRequestRef.current = pendingRequest;
    handleAskAI(pendingRequest.prompt, true);
  }, [pendingRequest, handleAskAI]);





  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.root, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        <View style={styles.content}>
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <Ionicons name="arrow-back" size={18} color={colors.primary} />
              <Text style={{ color: colors.primary, fontWeight: '700' }}>{t('assistant.back')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={showRewardedAd}
              style={[styles.rewardButton, { backgroundColor: colors.primarySoft, borderColor: colors.border }]}
            >
              <Ionicons name="gift-outline" size={16} color={colors.primary} />
              <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 12 }}>
                {t('assistant.watchAdButton')} {extraQueries > 0 ? `(+${extraQueries})` : ''}
              </Text>
            </TouchableOpacity>
          </View>
          <Text style={[styles.title, { color: colors.text }]}>{t('assistant.title')}</Text>
          <Text style={[styles.subtitle, { color: colors.muted }]}>{t('assistant.subtitle')}</Text>

          <ScrollView
            ref={scrollViewRef}
            style={styles.chat}
            contentContainerStyle={styles.messagesContent}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
          >
            <View style={[styles.messageRow, styles.assistantRow]}>
              <View style={[styles.assistantBubble, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={{ color: colors.text, lineHeight: 21 }}>{t('assistant.greeting')}</Text>
              </View>
            </View>
            {messages.map((message) => {
              const isUser = message.role === 'user';
              return (
                <View
                  key={message.id}
                  style={[styles.messageRow, isUser ? styles.userRow : styles.assistantRow]}
                >
                  <View
                    style={[
                      isUser ? styles.userBubble : styles.assistantBubble,
                      {
                        backgroundColor: isUser ? colors.primary : colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={{ color: isUser ? '#FFFFFF' : colors.text, lineHeight: 21 }}>
                      {message.text}
                    </Text>
                  </View>
                </View>
              );
            })}
            {errorMessage ? (
              <View style={[styles.messageRow, styles.assistantRow]}>
                <View style={[styles.assistantBubble, { backgroundColor: colors.surface, borderColor: colors.danger }]}>
                  <Text style={{ color: colors.danger, lineHeight: 21 }}>{errorMessage}</Text>
                </View>
              </View>
            ) : null}
            {isLoading ? (
              <View style={[styles.messageRow, styles.assistantRow]}>
                <View style={[styles.assistantBubble, styles.loadingBubble, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text style={{ color: colors.muted }}>{t('assistant.loading')}</Text>
                </View>
              </View>
            ) : null}
          </ScrollView>


          <View style={styles.suggestions}>

            <Text style={[styles.suggestionsTitle, { color: colors.muted }]}>{t('assistant.suggestionsTitle')}</Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.suggestionsList}
            >
              {options.map(({ label, prompt }) => (
                <TouchableOpacity
                  key={label}
                  accessibilityRole="button"
                  disabled={isLoading}
                  onPress={() => handleAskAI(prompt)}
                  style={[
                    styles.chip,
                    { backgroundColor: colors.primarySoft, borderColor: colors.border },
                    isLoading && styles.disabled,
                  ]}
                >
                  <Text style={{ color: colors.primary, fontWeight: '700' }}>{label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={styles.composer}>
            <TextInput
              value={input}
              onChangeText={setInput}
              editable={!isLoading}
              multiline
              placeholder={t('assistant.placeholder')}
              placeholderTextColor={colors.muted}
              style={[
                styles.input,
                { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            />
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t('assistant.sendAccessibility')}
              disabled={isLoading || !input.trim()}
              onPress={() => handleAskAI(input)}
              style={[
                styles.sendButton,
                { backgroundColor: colors.primary },
                (isLoading || !input.trim()) && styles.disabled,
              ]}
            >
              <Ionicons name="send" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flex: 1, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 0 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  backButton: { alignSelf: 'flex-start', paddingVertical: 6, marginBottom: 8 },
  rewardButton: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  title: { fontSize: 26, fontWeight: '800' },
  subtitle: { fontSize: 14, marginTop: 3, marginBottom: 8 },
  chat: { flex: 1, minHeight: 0 },
  messagesContent: { flexGrow: 1, justifyContent: 'flex-end', gap: 10, paddingVertical: 12 },
  messageRow: { width: '100%' },
  userRow: { alignItems: 'flex-end' },
  assistantRow: { alignItems: 'flex-start' },
  userBubble: { maxWidth: '86%', borderRadius: 18, borderBottomRightRadius: 5, paddingVertical: 11, paddingHorizontal: 14 },
  assistantBubble: { maxWidth: '86%', borderRadius: 18, borderBottomLeftRadius: 5, borderWidth: 1, paddingVertical: 11, paddingHorizontal: 14 },
  loadingBubble: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  suggestions: { marginTop: 6, marginBottom: 10 },
  suggestionsTitle: { fontSize: 13, fontWeight: '700', marginBottom: 8 },
  suggestionsList: { gap: 8, paddingRight: 20 },
  chip: { borderWidth: 1, borderRadius: 20, paddingVertical: 9, paddingHorizontal: 13 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  input: { flex: 1, minHeight: 48, maxHeight: 120, borderWidth: 1, borderRadius: 24, paddingHorizontal: 16, paddingVertical: 12, fontSize: 16 },
  sendButton: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.55 },
});
