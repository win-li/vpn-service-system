import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, Text, StyleSheet, TextInput, Button, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';

const Stack = createNativeStackNavigator();

// API 配置
const API_BASE = 'http://154.81.15.46:3000/api/v1';

// API 客户端
const api = {
  token: null as string | null,

  setToken(token: string) {
    this.token = token;
  },

  async request(path: string, options: any = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });

    return response.json();
  },

  async login(email: string, password: string) {
    const data = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (data.success && data.token) {
      this.setToken(data.token);
    }
    return data;
  },

  async getNodes() {
    return this.request('/vpn/nodes');
  },

  async getConfig(nodeId: string, protocol: string) {
    return this.request(`/vpn/config?nodeId=${nodeId}&protocol=${protocol}`);
  },
};

// 登录页面
function LoginScreen({ navigation }: any) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('提示', '请输入邮箱和密码');
      return;
    }

    setLoading(true);
    try {
      const result = await api.login(email, password);
      if (result.success) {
        navigation.replace('Home');
      } else {
        Alert.alert('登录失败', result.message);
      }
    } catch (error) {
      Alert.alert('错误', '网络请求失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>VPN Client</Text>
      <TextInput
        style={styles.input}
        placeholder="邮箱"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
      />
      <TextInput
        style={styles.input}
        placeholder="密码"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />
      {loading ? (
        <ActivityIndicator size="large" color="#007AFF" />
      ) : (
        <Button title="登录" onPress={handleLogin} />
      )}
      <StatusBar style="auto" />
    </View>
  );
}

// 主页面
function HomeScreen({ navigation }: any) {
  const [nodes, setNodes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    loadNodes();
  }, []);

  const loadNodes = async () => {
    try {
      const result = await api.getNodes();
      if (result.success) {
        setNodes(result.nodes);
      }
    } catch (error) {
      Alert.alert('错误', '加载节点失败');
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = async (node: any) => {
    try {
      const result = await api.getConfig(node.id, node.protocol);
      if (result.success) {
        Alert.alert('成功', `已获取 ${node.name} 的配置`);
        setConnected(true);
      } else {
        Alert.alert('失败', result.message);
      }
    } catch (error) {
      Alert.alert('错误', '获取配置失败');
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>选择节点</Text>
      <Text style={styles.status}>
        状态: {connected ? '🟢 已连接' : '🔴 未连接'}
      </Text>
      {nodes.map((node) => (
        <TouchableOpacity
          key={node.id}
          style={styles.nodeItem}
          onPress={() => handleConnect(node)}
        >
          <Text style={styles.nodeName}>{node.name}</Text>
          <Text style={styles.nodeInfo}>
            {node.region} | {node.protocol}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Login">
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'VPN' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  input: {
    width: '100%',
    height: 50,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 15,
    marginBottom: 15,
  },
  status: {
    fontSize: 16,
    marginBottom: 20,
  },
  nodeItem: {
    width: '100%',
    padding: 15,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    marginBottom: 10,
  },
  nodeName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  nodeInfo: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
  },
});