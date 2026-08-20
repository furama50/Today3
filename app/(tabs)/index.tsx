import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

type Task = {
  id: string;
  title: string;
  completed: boolean;
};

type StoredTasks = {
  date: string;
  tasks: Task[];
};

const STORAGE_KEY = '@today3/tasks';
const MAX_TASKS = 3;

function getDateKey() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getTodayLabel() {
  const today = new Date();
  const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
  return `${today.getMonth() + 1}月${today.getDate()}日（${weekdays[today.getDay()]}）`;
}

export default function HomeScreen() {
  const dateKey = useMemo(getDateKey, []);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [draft, setDraft] = useState('');
  const [inputError, setInputError] = useState('');
  const [isLoaded, setIsLoaded] = useState(false);

  const completedCount = tasks.filter((task) => task.completed).length;
  const isAchieved = tasks.length === MAX_TASKS && completedCount === MAX_TASKS;

  useEffect(() => {
    async function loadTasks() {
      try {
        const storedValue = await AsyncStorage.getItem(STORAGE_KEY);
        if (storedValue) {
          const stored: StoredTasks = JSON.parse(storedValue);
          if (stored.date === dateKey && Array.isArray(stored.tasks)) {
            setTasks(stored.tasks.slice(0, MAX_TASKS));
          }
        }
      } catch {
        // 保存データが壊れていても、空の状態でアプリを使い続けられるようにします。
      } finally {
        setIsLoaded(true);
      }
    }

    loadTasks();
  }, [dateKey]);

  useEffect(() => {
    if (!isLoaded) {
      return;
    }

    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ date: dateKey, tasks })).catch(() => {
      // 次回起動時に再試行できるため、保存エラーで操作を止めません。
    });
  }, [dateKey, isLoaded, tasks]);

  function addTask() {
    const title = draft.trim();

    if (!title) {
      setInputError('タスクを入力してください');
      return;
    }

    if (tasks.length >= MAX_TASKS) {
      setInputError('今日のタスクは3つまでです');
      return;
    }

    setTasks((currentTasks) => [
      ...currentTasks,
      {
        id: `${Date.now()}-${Math.random()}`,
        title,
        completed: false,
      },
    ]);
    setDraft('');
    setInputError('');
  }

  function toggleTask(id: string) {
    setTasks((currentTasks) =>
      currentTasks.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task,
      ),
    );
  }

  function deleteTask(id: string) {
    setTasks((currentTasks) => currentTasks.filter((task) => task.id !== id));
  }

  if (!isLoaded) {
    return (
      <SafeAreaView style={styles.loadingScreen}>
        <StatusBar style="dark" />
        <ActivityIndicator color="#315C4B" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View>
              <Text style={styles.eyebrow}>TODAY3</Text>
              <Text style={styles.title}>今日やること</Text>
              <Text style={styles.date}>{getTodayLabel()}</Text>
            </View>
            <View style={styles.headerIcon}>
              <Ionicons name="sunny-outline" size={26} color="#315C4B" />
            </View>
          </View>

          <View style={styles.progressCard}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressTitle}>
                {isAchieved ? '今日の3つ、達成！' : '今日の進み具合'}
              </Text>
              <Text style={styles.progressCount}>
                {completedCount} / {MAX_TASKS}
              </Text>
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[styles.progressFill, { width: `${(completedCount / MAX_TASKS) * 100}%` }]}
              />
            </View>
            {isAchieved ? (
              <View style={styles.achievementMessage}>
                <Text style={styles.achievementEmoji}>🎉</Text>
                <Text style={styles.achievementText}>すばらしい一日です。おつかれさま！</Text>
              </View>
            ) : (
              <Text style={styles.progressHint}>大切なことを3つに絞って進めよう</Text>
            )}
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>タスク</Text>
            <Text style={styles.sectionCount}>{tasks.length} / 3件</Text>
          </View>

          <View style={styles.taskList}>
            {tasks.length === 0 ? (
              <View style={styles.emptyState}>
                <View style={styles.emptyIcon}>
                  <Ionicons name="list-outline" size={25} color="#789084" />
                </View>
                <Text style={styles.emptyTitle}>最初のタスクを追加しましょう</Text>
                <Text style={styles.emptyDescription}>今日やることを1つずつ書き出してみてください</Text>
              </View>
            ) : (
              tasks.map((task, index) => (
                <View key={task.id} style={styles.taskCard}>
                  <Pressable
                    accessibilityLabel={`${task.title}を${task.completed ? '未完了に戻す' : '完了にする'}`}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: task.completed }}
                    onPress={() => toggleTask(task.id)}
                    style={({ pressed }) => [
                      styles.checkbox,
                      task.completed && styles.checkedCheckbox,
                      pressed && styles.pressed,
                    ]}>
                    {task.completed ? <Ionicons name="checkmark" size={18} color="#FFFFFF" /> : null}
                  </Pressable>
                  <Text style={[styles.taskNumber, task.completed && styles.completedText]}>0{index + 1}</Text>
                  <Text style={[styles.taskTitle, task.completed && styles.completedText]} numberOfLines={3}>
                    {task.title}
                  </Text>
                  <Pressable
                    accessibilityLabel={`${task.title}を削除`}
                    accessibilityRole="button"
                    hitSlop={10}
                    onPress={() => deleteTask(task.id)}
                    style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}>
                    <Ionicons name="trash-outline" size={20} color="#9AA69F" />
                  </Pressable>
                </View>
              ))
            )}
          </View>

          <View style={styles.addSection}>
            <Text style={styles.inputLabel}>新しいタスク</Text>
            <View style={styles.inputRow}>
              <TextInput
                accessibilityLabel="新しいタスク"
                editable={tasks.length < MAX_TASKS}
                maxLength={80}
                onChangeText={(text) => {
                  setDraft(text);
                  if (inputError) setInputError('');
                }}
                onSubmitEditing={addTask}
                placeholder={tasks.length >= MAX_TASKS ? '3件登録済みです' : '例：資料を仕上げる'}
                placeholderTextColor="#A4B0AA"
                returnKeyType="done"
                style={styles.input}
                value={draft}
              />
              <Pressable
                accessibilityLabel="タスクを追加"
                accessibilityRole="button"
                disabled={tasks.length >= MAX_TASKS}
                onPress={addTask}
                style={({ pressed }) => [
                  styles.addButton,
                  tasks.length >= MAX_TASKS && styles.disabledButton,
                  pressed && styles.pressed,
                ]}>
                <Ionicons name="add" size={24} color="#FFFFFF" />
              </Pressable>
            </View>
            {inputError ? <Text style={styles.errorText}>{inputError}</Text> : null}
            {tasks.length >= MAX_TASKS ? (
              <Text style={styles.limitText}>3つに集中して、今日を気持ちよく終えましょう</Text>
            ) : (
              <Text style={styles.characterHint}>あと{MAX_TASKS - tasks.length}件追加できます</Text>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F7F9F7',
  },
  loadingScreen: {
    alignItems: 'center',
    backgroundColor: '#F7F9F7',
    flex: 1,
    justifyContent: 'center',
  },
  flex: {
    flex: 1,
  },
  content: {
    paddingBottom: 34,
    paddingHorizontal: 22,
    paddingTop: 24,
  },
  header: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 26,
  },
  eyebrow: {
    color: '#6C8276',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2.4,
    marginBottom: 8,
  },
  title: {
    color: '#19332A',
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: -0.8,
  },
  date: {
    color: '#789084',
    fontSize: 15,
    marginTop: 7,
  },
  headerIcon: {
    alignItems: 'center',
    backgroundColor: '#E6F0E9',
    borderRadius: 20,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  progressCard: {
    backgroundColor: '#315C4B',
    borderRadius: 22,
    marginBottom: 30,
    padding: 20,
  },
  progressHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
  progressCount: {
    color: '#D5E8DB',
    fontSize: 15,
    fontWeight: '600',
  },
  progressTrack: {
    backgroundColor: '#527967',
    borderRadius: 4,
    height: 7,
    marginTop: 16,
    overflow: 'hidden',
  },
  progressFill: {
    backgroundColor: '#D8EEB8',
    borderRadius: 4,
    height: '100%',
  },
  progressHint: {
    color: '#C5DCCE',
    fontSize: 13,
    marginTop: 13,
  },
  achievementMessage: {
    alignItems: 'center',
    flexDirection: 'row',
    marginTop: 12,
  },
  achievementEmoji: {
    fontSize: 17,
    marginRight: 7,
  },
  achievementText: {
    color: '#E4F2D5',
    flex: 1,
    fontSize: 13,
  },
  sectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    color: '#19332A',
    fontSize: 20,
    fontWeight: '700',
  },
  sectionCount: {
    color: '#789084',
    fontSize: 14,
  },
  taskList: {
    gap: 10,
    minHeight: 92,
  },
  taskCard: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#E7EDE9',
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    minHeight: 70,
    paddingHorizontal: 15,
    paddingVertical: 13,
  },
  checkbox: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#9CB1A5',
    borderRadius: 8,
    borderWidth: 1.5,
    height: 25,
    justifyContent: 'center',
    width: 25,
  },
  checkedCheckbox: {
    backgroundColor: '#315C4B',
    borderColor: '#315C4B',
  },
  taskNumber: {
    color: '#A5B2AA',
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 12,
    width: 23,
  },
  taskTitle: {
    color: '#264438',
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
  },
  completedText: {
    color: '#9AA69F',
    textDecorationLine: 'line-through',
  },
  deleteButton: {
    marginLeft: 10,
    padding: 4,
  },
  pressed: {
    opacity: 0.65,
  },
  emptyState: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#E7EDE9',
    borderRadius: 16,
    borderStyle: 'dashed',
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 19,
  },
  emptyIcon: {
    alignItems: 'center',
    backgroundColor: '#EFF4F0',
    borderRadius: 19,
    height: 38,
    justifyContent: 'center',
    marginBottom: 8,
    width: 38,
  },
  emptyTitle: {
    color: '#466054',
    fontSize: 15,
    fontWeight: '600',
  },
  emptyDescription: {
    color: '#94A39A',
    fontSize: 12,
    marginTop: 5,
    textAlign: 'center',
  },
  addSection: {
    marginTop: 30,
  },
  inputLabel: {
    color: '#466054',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 9,
  },
  inputRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderColor: '#DCE6DF',
    borderRadius: 14,
    borderWidth: 1,
    color: '#264438',
    flex: 1,
    fontSize: 16,
    height: 52,
    paddingHorizontal: 16,
  },
  addButton: {
    alignItems: 'center',
    backgroundColor: '#315C4B',
    borderRadius: 14,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
  disabledButton: {
    backgroundColor: '#B7C4BC',
  },
  errorText: {
    color: '#B64E4E',
    fontSize: 13,
    marginTop: 8,
  },
  characterHint: {
    color: '#94A39A',
    fontSize: 12,
    marginTop: 8,
  },
  limitText: {
    color: '#6C8276',
    fontSize: 12,
    marginTop: 8,
  },
});
