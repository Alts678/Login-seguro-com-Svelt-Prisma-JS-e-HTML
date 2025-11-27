<script lang="ts">
  import { api } from '$lib/api';
  import { goto } from '$app/navigation';
  import { onMount } from 'svelte';

  let sessions: any[] = [];
  let loading = true;
  let error = '';

  onMount(async () => {
    try {
      sessions = await api.getSessions();
    } catch (err) {
      error = err instanceof Error ? err.message : 'Erro ao carregar sessões';
    } finally {
      loading = false;
    }
  });

  async function handleLogout() {
    try {
      await api.logout();
      await goto('/login');
    } catch (err) {
      error = err instanceof Error ? err.message : 'Erro ao fazer logout';
    }
  }

  async function handleRevoke(id: string) {
    try {
      await api.revokeSession(id);
      sessions = sessions.filter((s) => s.id !== id);
    } catch (err) {
      error = err instanceof Error ? err.message : 'Erro ao revogar sessão';
    }
  }

  async function handleRotate() {
    try {
      await api.rotateSession();
      sessions = await api.getSessions();
    } catch (err) {
      error = err instanceof Error ? err.message : 'Erro ao rotacionar sessão';
    }
  }
</script>

<div class="max-w-2xl mx-auto mt-10 p-6 bg-white rounded shadow">
  <h1 class="text-3xl font-bold mb-4">Minhas Sessões</h1>

  {#if error}
    <div class="text-red-600 text-sm mb-4">{error}</div>
  {/if}

  {#if loading}
    <p>Carregando...</p>
  {:else}
    <div class="space-y-4">
      {#each sessions as session (session.id)}
        <div class="border p-4 rounded flex justify-between items-center">
          <div>
            <p class="text-sm text-gray-600">ID: {session.id.slice(0, 8)}...</p>
            <p class="text-sm text-gray-600">Criada: {new Date(session.createdAt).toLocaleString()}</p>
            <p class="text-sm text-gray-600">Expira: {new Date(session.expiresAt).toLocaleString()}</p>
          </div>
          <button
            on:click={() => handleRevoke(session.id)}
            class="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
          >
            Revogar
          </button>
        </div>
      {/each}
    </div>

    <div class="mt-6 flex gap-4">
      <button
        on:click={handleRotate}
        class="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
      >
        Rotacionar Sessão
      </button>
      <button
        on:click={handleLogout}
        class="bg-yellow-600 text-white px-4 py-2 rounded hover:bg-yellow-700"
      >
        Logout
      </button>
    </div>
  {/if}
</div>
