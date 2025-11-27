<script lang="ts">
  import { api } from '$lib/api';
  import { goto } from '$app/navigation';

  let email = '';
  let password = '';
  let error = '';
  let loading = false;

  async function handleLogin() {
    error = '';
    loading = true;
    try {
      await api.login(email, password);
      await goto('/app');
    } catch (err) {
      error = err instanceof Error ? err.message : 'Login falhou';
    } finally {
      loading = false;
    }
  }
</script>

<form on:submit|preventDefault={handleLogin} class="max-w-sm mx-auto mt-10 p-6 bg-white rounded shadow flex flex-col gap-4">
  <h2 class="text-2xl font-bold mb-2">Login</h2>
  <input
    class="border p-2 rounded"
    type="email"
    placeholder="Email"
    bind:value={email}
    required
    disabled={loading}
  />
  <input
    class="border p-2 rounded"
    type="password"
    placeholder="Senha"
    bind:value={password}
    required
    minlength="6"
    disabled={loading}
  />
  {#if error}
    <div class="text-red-600 text-sm">{error}</div>
  {/if}
  <button
    class="bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition disabled:opacity-50"
    type="submit"
    disabled={loading}
  >
    {loading ? 'Entrando...' : 'Entrar'}
  </button>
  <a href="/register" class="text-blue-600 text-sm mt-2">Não tem conta? Cadastre-se</a>
</form>
