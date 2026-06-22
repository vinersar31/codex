import { useState, useEffect, useCallback, useMemo } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import Fuse from 'fuse.js';
import { db } from '@/lib/firebase';
import { CodexItem, ChatMessage } from '@/types';

export function useCodexRAG() {
  const [items, setItems] = useState<CodexItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<CodexItem[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [aiLoading, setAiLoading] = useState(false);

  // Load items from Firestore
  useEffect(() => {
    async function fetchItems() {
      try {
        const querySnapshot = await getDocs(collection(db, 'codex'));
        const fetchedItems: CodexItem[] = [];
        querySnapshot.forEach((doc) => {
          fetchedItems.push({ id: doc.id, ...doc.data() } as CodexItem);
        });
        setItems(fetchedItems);
      } catch (error) {
        console.error("Error fetching documents: ", error);
      } finally {
        setLoading(false);
      }
    }
    fetchItems();
  }, []);

  // Initialize Fuse.js
  const fuse = useMemo(() => {
    return new Fuse(items, {
      keys: ['title', 'content', 'category', 'metadata'],
      threshold: 0.3,
      includeScore: true,
    });
  }, [items]);

  // Handle search dynamically
  useEffect(() => {
    if (query.trim() === '') {
      setSearchResults(items.slice(0, 5)); // show recent/top 5 by default if empty
    } else {
      const results = fuse.search(query).map(r => r.item);
      setSearchResults(results.slice(0, 5));
    }
  }, [query, fuse, items]);

  const askAI = useCallback(async (userQuery: string) => {
    if (!userQuery.trim()) return;

    // 1. Get top 5 relevant documents
    const relevantDocs = fuse.search(userQuery).map(r => r.item).slice(0, 5);

    // 2. Format context
    const contextString = relevantDocs.map(doc =>
      `Title: ${doc.title}\nCategory: ${doc.category}\nContent: ${doc.content}\nMetadata: ${JSON.stringify(doc.metadata)}`
    ).join('\n\n---\n\n');

    // 3. Prepare messages
    const systemMessage: ChatMessage = {
      role: 'system',
      content: `You are an expert developer assistant. Use the following context from the user's personal knowledge base to answer their question. If the answer is not in the context, use your general knowledge but mention that it's not in their personal notes. \n\nContext:\n${contextString}`
    };

    const userMessage: ChatMessage = {
      role: 'user',
      content: userQuery
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setAiLoading(true);

    try {
      // 4. Retrieve API Key
      const apiKey = localStorage.getItem('openai_api_key');
      if (!apiKey) {
        throw new Error('OpenAI API key not found in settings.');
      }

      // 5. Call OpenAI API
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo', // or gpt-4
          messages: [systemMessage, ...newMessages],
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.statusText}`);
      }

      const data = await response.json();
      const aiResponseContent = data.choices[0].message.content;

      setMessages([...newMessages, { role: 'assistant', content: aiResponseContent }]);
    } catch (error: any) {
      console.error('Error calling AI:', error);
      setMessages([...newMessages, { role: 'assistant', content: `**Error:** ${error.message || 'Failed to get response.'}` }]);
    } finally {
      setAiLoading(false);
      setQuery(''); // Clear input after asking
    }
  }, [fuse, messages]);

  return {
    items,
    loading,
    query,
    setQuery,
    searchResults,
    askAI,
    messages,
    aiLoading
  };
}
