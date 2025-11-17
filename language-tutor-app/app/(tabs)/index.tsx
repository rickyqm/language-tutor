import React, { useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from "react-native";

// CHANGE THIS: put your Mac IP here instead of 192.168.1.23
const BACKEND_URL = "http://192.168.8.109:3001/chat";

type Message = {
  id: string;
  from: "user" | "bot";
  text: string;
};

type Sections = {
  tutorReply: string;
  correction: string;
  translation: string;
  suggestedAnswers: string[];
};

function parseReply(raw: string): Sections {
  const sections: Sections = {
    tutorReply: "",
    correction: "",
    translation: "",
    suggestedAnswers: [],
  };

  const lines = raw
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  let current: "tutor" | "correction" | "translation" | "answers" | "" = "";

  for (const line of lines) {
    if (line.startsWith("1) TUTOR_REPLY:")) {
      current = "tutor";
      sections.tutorReply = line.replace("1) TUTOR_REPLY:", "").trim();
      continue;
    }
    if (line.startsWith("2) CORRECTION:")) {
      current = "correction";
      sections.correction = line.replace("2) CORRECTION:", "").trim();
      continue;
    }
    if (line.startsWith("3) TRANSLATION:")) {
      current = "translation";
      sections.translation = line.replace("3) TRANSLATION:", "").trim();
      continue;
    }
    if (line.startsWith("4) SUGGESTED_ANSWERS:")) {
      current = "answers";
      continue;
    }

    if (current === "tutor") {
      sections.tutorReply += " " + line;
    } else if (current === "correction") {
      sections.correction += " " + line;
    } else if (current === "translation") {
      sections.translation += " " + line;
    } else if (current === "answers") {
      const cleaned = line.replace(/^[0-9]+\)\s*/, "");
      if (cleaned.length > 0) sections.suggestedAnswers.push(cleaned);
    }
  }

  return sections;
}

export default function LanguageTutorScreen() {
  const [language, setLanguage] = useState<"fr" | "it" | "zh">("zh");
  const [level, setLevel] = useState<"low" | "medium" | "high">("low");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [suggested, setSuggested] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const nativeLanguage = "en";

  const sendMessage = async (content: string) => {
    if (!content.trim() || loading) return;

    const newUserMessage: Message = {
      id: Date.now().toString() + "_user",
      from: "user",
      text: content.trim(),
    };
    const newMessages = [...messages, newUserMessage];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    const historyForApi = newMessages.map((m) => ({
      role: m.from === "user" ? "user" : "assistant",
      content: m.text,
    }));

    try {
      const res = await fetch(BACKEND_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language,
          level,
          nativeLanguage,
          history: historyForApi.slice(-8),
          message: content,
        }),
      });

      const data = await res.json();

      if (!data.reply) {
        throw new Error("No reply from server");
      }

      const parsed = parseReply(data.reply as string);

      const combinedText =
        parsed.tutorReply +
        (parsed.translation ? "\n\n" + parsed.translation : "") +
        (parsed.correction && parsed.correction !== "No correction needed."
          ? "\n\nCorrection: " + parsed.correction
          : "");

      const botMessage: Message = {
        id: Date.now().toString() + "_bot",
        from: "bot",
        text: combinedText.trim(),
      };

      setMessages((prev) => [...prev, botMessage]);
      setSuggested(parsed.suggestedAnswers || []);
    } catch (err) {
      console.error("Client error:", err);
      const errorMessage: Message = {
        id: Date.now().toString() + "_err",
        from: "bot",
        text: "Error talking to tutor. Check that your Mac server is running.",
      };
      setMessages((prev) => [...prev, errorMessage]);
      setSuggested([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = () => {
    sendMessage(input);
  };

  const handleSuggestedTap = (option: string) => {
    sendMessage(option);
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isUser = item.from === "user";
    return (
      <View
        style={[
          styles.messageBubble,
          isUser ? styles.userBubble : styles.botBubble,
        ]}
      >
        <Text style={styles.messageText}>{item.text}</Text>
      </View>
    );
  };

  const LangButton = ({
    value,
    label,
  }: {
    value: "fr" | "it" | "zh";
    label: string;
  }) => (
    <TouchableOpacity
      onPress={() => setLanguage(value)}
      style={[
        styles.chip,
        language === value && styles.chipActive,
      ]}
    >
      <Text
        style={[
          styles.chipText,
          language === value && styles.chipTextActive,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  const LevelButton = ({
    value,
    label,
  }: {
    value: "low" | "medium" | "high";
    label: string;
  }) => (
    <TouchableOpacity
      onPress={() => setLevel(value)}
      style={[
        styles.chip,
        level === value && styles.chipActive,
      ]}
    >
      <Text
        style={[
          styles.chipText,
          level === value && styles.chipTextActive,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={80}
      >
        <View style={styles.topBar}>
          <Text style={styles.title}>Language Tutor</Text>
          <Text style={styles.subtitle}>Practice FR / IT / 中文</Text>

          <View style={styles.row}>
            <LangButton value="fr" label="FR" />
            <LangButton value="it" label="IT" />
            <LangButton value="zh" label="中文" />
          </View>

          <View style={styles.row}>
            <LevelButton value="low" label="Low" />
            <LevelButton value="medium" label="Medium" />
            <LevelButton value="high" label="High" />
          </View>
        </View>

        <FlatList
          style={styles.messagesList}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
        />

        {suggested.length > 0 && (
          <View style={styles.suggestedContainer}>
            <Text style={styles.suggestedTitle}>Try answering:</Text>
            {suggested.map((opt, index) => (
              <TouchableOpacity
                key={index}
                style={styles.suggestedButton}
                onPress={() => handleSuggestedTap(opt)}
              >
                <Text style={styles.suggestedText}>{opt}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            placeholder="Write something..."
            value={input}
            onChangeText={setInput}
            multiline
          />
          <TouchableOpacity
            style={styles.sendButton}
            onPress={handleSend}
            disabled={loading}
          >
            <Text style={styles.sendText}>{loading ? "..." : "Send"}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f5f5" },
  topBar: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#ddd",
    backgroundColor: "#ffffff",
  },
  title: { fontSize: 20, fontWeight: "600" },
  subtitle: { fontSize: 12, color: "#666", marginTop: 2, marginBottom: 8 },
  row: { flexDirection: "row", marginBottom: 6 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#aaa",
    marginRight: 6,
  },
  chipActive: { backgroundColor: "#000", borderColor: "#000" },
  chipText: { fontSize: 12, color: "#333" },
  chipTextActive: { color: "#fff" },
  messagesList: { flex: 1, paddingHorizontal: 12, paddingTop: 8 },
  messageBubble: {
    maxWidth: "80%",
    borderRadius: 16,
    padding: 10,
    marginVertical: 4,
  },
  userBubble: { alignSelf: "flex-end", backgroundColor: "#DCF8C6" },
  botBubble: { alignSelf: "flex-start", backgroundColor: "#ffffff" },
  messageText: { fontSize: 14 },
  suggestedContainer: { paddingHorizontal: 12, paddingBottom: 8 },
  suggestedTitle: { fontSize: 12, color: "#444", marginBottom: 4 },
  suggestedButton: {
    backgroundColor: "#ffffff",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  suggestedText: { fontSize: 13 },
  inputBar: {
    flexDirection: "row",
    padding: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#ddd",
    backgroundColor: "#ffffff",
  },
  input: {
    flex: 1,
    minHeight: 36,
    maxHeight: 100,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 18,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 14,
    backgroundColor: "#fff",
  },
  sendButton: {
    marginLeft: 8,
    backgroundColor: "#000",
    borderRadius: 18,
    paddingHorizontal: 14,
    justifyContent: "center",
  },
  sendText: { color: "#fff", fontSize: 14 },
});
