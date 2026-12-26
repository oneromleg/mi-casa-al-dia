
import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { EmptyState, Screen, useTheme } from '../../src/components/UI';
import { useAppStore } from '../../src/store/AppStore';
import { AdBanner } from '../../src/components/AdBanner';
import { BANNER_STATS, REWARDED_ADVANCED_STATS } from '../../src/config/ads';
import { RewardedAd, RewardedAdEventType, TestIds } from 'react-native-google-mobile-ads';

const REWARDED_UNIT_ID = __DEV__ ? TestIds.REWARDED : REWARDED_ADVANCED_STATS;
const SCREEN_WIDTH = Dimensions.get('window').width;

export default function StatisticsScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { state } = useAppStore();
  const { expenses, invoices, repairs } = state;
  const [advancedUnlocked, setAdvancedUnlocked] = useState(false);
  const [isRewardedLoaded, setIsRewardedLoaded] = useState(false);
  const rewardedAdRef = React.useRef<RewardedAd | null>(null);

  React.useEffect(() => {
    const rewarded = RewardedAd.createForAdRequest(REWARDED_UNIT_ID, {
      requestNonPersonalizedAdsOnly: true,
    });
    rewardedAdRef.current = rewarded;

    const unsubscribeLoaded = rewarded.addAdEventListener(RewardedAdEventType.LOADED, () => {
      setIsRewardedLoaded(true);
    });

    const unsubscribeEarned = rewarded.addAdEventListener(
      RewardedAdEventType.EARNED_REWARD,
      () => {
        setAdvancedUnlocked(true);
      },
    );

    rewarded.load();

    return () => {
      unsubscribeLoaded();
      unsubscribeEarned();
    };
  }, []);

  const showAdvancedStatsAd = () => {
    if (rewardedAdRef.current && isRewardedLoaded) {
      rewardedAdRef.current.show();
      setIsRewardedLoaded(false);
      rewardedAdRef.current.load();
    } else {
      Alert.alert(t('assistant.errors.adNotReady') || 'Ad not ready yet. Please try again.');
      rewardedAdRef.current?.load();
    }
  };


  // 1. Procesamiento de datos: Filtrar por mes actual y mes pasado
  const { comparativeData, top3, historicalData } = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const lastMonthDate = new Date(currentYear, currentMonth - 1, 1);
    const lastMonth = lastMonthDate.getMonth();
    const lastMonthYear = lastMonthDate.getFullYear();

    // Función auxiliar para sumar montos por categoría
    const aggregateByCategory = (items: any[], amountKey: string) => {
      return items.reduce((acc, item) => {
        const cat = item.category || 'Otros';
        if (!acc[cat]) acc[cat] = 0;
        acc[cat] += Number((item as any)[amountKey] ?? 0);
        return acc;
      }, {} as Record<string, number>);
    };

    // Filtrar datos por mes y año
    const filterByMonth = (items: any[], month: number, year: number) => {
      return items.filter(item => {
        const d = new Date(item.date);
        return d.getMonth() === month && d.getFullYear() === year;
      });
    };

    const currentExpenses = filterByMonth(expenses, currentMonth, currentYear);
    const currentInvoices = filterByMonth(invoices, currentMonth, currentYear);
    const currentRepairs = filterByMonth(repairs, currentMonth, currentYear);

    const lastExpenses = filterByMonth(expenses, lastMonth, lastMonthYear);
    const lastInvoices = filterByMonth(invoices, lastMonth, lastMonthYear);
    const lastRepairs = filterByMonth(repairs, lastMonth, lastMonthYear);

    // Unificar categorías
    const currentAgg = {
      ...aggregateByCategory(currentExpenses, 'amount'),
      ...aggregateByCategory(currentInvoices, 'amount'),
      ...aggregateByCategory(currentRepairs, 'cost'),
    };

    const lastAgg = {
      ...aggregateByCategory(lastExpenses, 'amount'),
      ...aggregateByCategory(lastInvoices, 'amount'),
      ...aggregateByCategory(lastRepairs, 'cost'),
    };

    // Obtener todas las categorías únicas
    const allCategories = Array.from(new Set([
      ...Object.keys(currentAgg),
      ...Object.keys(lastAgg)
    ]));

    // Encontrar el monto máximo global para escalar las barras
    let maxAmount = 0;
    allCategories.forEach(cat => {
      maxAmount = Math.max(maxAmount, currentAgg[cat] || 0, lastAgg[cat] || 0);
    });

    // Estructurar datos para la vista comparativa
    const comparative = allCategories.map(category => ({
      category,
      thisMonth: currentAgg[category] || 0,
      lastMonth: lastAgg[category] || 0,
    })).sort((a, b) => b.thisMonth - a.thisMonth); // Ordenar por el mes actual

    // Top 3 categorías de este mes
        const top3 = Object.entries(currentAgg)
      .map(([category, amount]) => ({ category, amount: Number(amount ?? 0) }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 3);

    const historicalMap: Record<string, number> = {};
    for (let i = 14; i >= 0; i--) {
      const d = new Date(currentYear, currentMonth - i, 1);
      const mKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      historicalMap[mKey] = 0;
    }

    const processHistorical = (items: any[], amountKey: string) => {
      items.forEach(item => {
        if (!item.date) return;
        const mKey = item.date.slice(0, 7);
        if (historicalMap[mKey] !== undefined) {
          historicalMap[mKey] += Number((item as any)[amountKey] ?? 0);
        }
      });
    };

    processHistorical(expenses, 'amount');
    processHistorical(invoices, 'amount');
    processHistorical(repairs, 'cost');

    const historicalData = Object.entries(historicalMap).map(([month, total]) => ({
      month,
      total,
    })).sort((a, b) => a.month.localeCompare(b.month));

    return { comparativeData: comparative, top3, maxAmount, historicalData };
  }, [expenses, invoices, repairs]);

  // Ancho máximo disponible para la barra (restamos padding y espacio del texto)
  const MAX_BAR_WIDTH = SCREEN_WIDTH - 100;

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    contentContainer: {
      padding: 20,
      paddingBottom: 40,
    },
    title: {
      fontSize: 24,
      fontWeight: 'bold',
      color: '#1B873F', // Verde principal
      marginBottom: 8,
    },
    subtitle: {
      fontSize: 16,
      color: theme.muted || '#666',
      marginBottom: 24,
    },
        card: {
      backgroundColor: theme.surface,
      borderRadius: 12,
      padding: 16,
      marginBottom: 24,
      borderWidth: 1,

      borderColor: theme.border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3,
    },
    chartTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: '#1B873F', // Verde principal
      marginBottom: 16,
    },
    legendContainer: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      marginBottom: 20,
    },
    legendItem: {
      flexDirection: 'row',
      alignItems: 'center',
      marginLeft: 15,
    },
    legendColor: {
      width: 12,
      height: 12,
      borderRadius: 3,
      marginRight: 5,
    },
    legendText: {
      color: theme.text,
      fontSize: 14,
    },
    categoryTitle: {
      fontSize: 15,
      fontWeight: 'bold',
      color: theme.text,
      marginBottom: 10,
      marginTop: 10,
    },
    rowContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 8,
    },
    bar: {
      height: 20,
      borderRadius: 4,
      marginRight: 8,
    },
    barValue: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.text,
    },
    top3Item: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.border || '#eee',
    },
    top3Category: {
      fontSize: 16,
      color: theme.text,
      fontWeight: '500',
    },
    top3Amount: {
      fontSize: 16,
      color: '#1B873F', // Verde principal
      fontWeight: 'bold',
    },
    emptyText: {
      color: theme.muted || '#999',
      textAlign: 'center',
      marginTop: 20,
      marginBottom: 10,
    },
    unlockButton: {
      backgroundColor: theme.primary,
      borderRadius: 14,
      padding: 14,
      alignItems: 'center',
      marginBottom: 24,
    },
    unlockButtonText: {
      color: '#fff',
      fontWeight: '800',
      fontSize: 16,
    },
    historicalItem: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: theme.border || '#eee',
    },
  });











































































    return (
    <Screen title="Estadísticas" subtitle="Comparativa de gastos: Este mes vs Mes pasado">
      <TouchableOpacity onPress={() => router.back()} style={{ alignSelf: 'flex-start', marginBottom: 12 }}>
        <Ionicons name="arrow-back" size={24} color={theme.text} />
      </TouchableOpacity>

      {/* Gráfica de Barras Horizontales Nativas */}
      <View style={styles.card}>
        <Text style={styles.chartTitle}>Gastos por Categoría</Text>
        
        <View style={styles.legendContainer}>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: '#1B873F' }]} />
            <Text style={styles.legendText}>Este Mes</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: '#A5D6A7' }]} />
            <Text style={styles.legendText}>Mes Pasado</Text>
          </View>
        </View>

        {comparativeData.length > 0 ? (
          comparativeData.map((item, index) => (
            <View key={index}>
              <Text style={styles.categoryTitle}>{item.category}</Text>
              
              {/* Barra Mes Actual */}
              <View style={styles.rowContainer}>
                <View 
                  style={[
                    styles.bar, 
                    { 
                      width: Math.max((item.thisMonth / (comparativeData.length ? item.thisMonth + item.lastMonth : 1)) * MAX_BAR_WIDTH, 0), 
                      backgroundColor: '#1B873F' 
                    }
                  ]} 
                />
                <Text style={styles.barValue}>{item.thisMonth.toFixed(2)} €</Text>
              </View>

              {/* Barra Mes Pasado */}
              <View style={styles.rowContainer}>
                <View 
                  style={[
                    styles.bar, 
                    { 
                      width: Math.max((item.lastMonth / (comparativeData.length ? item.thisMonth + item.lastMonth : 1)) * MAX_BAR_WIDTH, 0), 
                      backgroundColor: '#A5D6A7' 
                    }
                  ]} 
                />
                <Text style={styles.barValue}>{item.lastMonth.toFixed(2)} €</Text>
              </View>
            </View>
          ))
        ) : (
          <EmptyState title="No hay datos suficientes" text="Registra algunos gastos para ver la comparativa." icon="bar-chart-outline" />
        )}
      </View>

      {/* Top 3 Categorías */}
      <View style={styles.card}>
        <Text style={styles.chartTitle}>Top 3 Categorías (Este Mes)</Text>
        {top3.length > 0 ? (
          top3.map((item, index) => (
            <View key={index} style={styles.top3Item}>
              <Text style={styles.top3Category}>{index + 1}. {item.category}</Text>
              <Text style={styles.top3Amount}>{item.amount.toFixed(2)} €</Text>
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>Aún no has registrado gastos este mes.</Text>
        )}
      </View>

      {/* Botón y Sección de Estadísticas Avanzadas */}
      {!advancedUnlocked ? (
        <TouchableOpacity style={styles.unlockButton} onPress={showAdvancedStatsAd}>
          <Text style={styles.unlockButtonText}>Ver estadísticas avanzadas (ver anuncio)</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.card}>
          <Text style={styles.chartTitle}>Estadísticas Avanzadas (Histórico &gt; 12 Meses)</Text>
          {historicalData.map((item, index) => (
            <View key={index} style={styles.historicalItem}>
              <Text style={{ color: theme.text, fontWeight: '500' }}>{item.month}</Text>
              <Text style={{ color: '#1B873F', fontWeight: 'bold' }}>{item.total.toFixed(2)} €</Text>
            </View>
          ))}
        </View>
      )}

      <AdBanner unitId={BANNER_STATS} />
    </Screen>
  );
}
