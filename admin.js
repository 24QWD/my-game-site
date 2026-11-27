// ===========================================================
// ЛАБОРАТОРНАЯ №10: Административная панель
// ===========================================================

// ⚠️ ЗАМЕНИ НА СВОЙ EMAIL АДМИНИСТРАТОРА!
const ADMIN_EMAIL = 'admin@mail.ru';

// ===========================================================
// ПРОВЕРКА ДОСТУПА
// ===========================================================

document.addEventListener('DOMContentLoaded', function() {
    waitForAuthForAdmin();
});

function waitForAuthForAdmin() {
    if (window.firebaseReady && window.auth) {
        checkAdminAccess();
    } else {
        setTimeout(waitForAuthForAdmin, 100);
    }
}

async function checkAdminAccess() {
    const { onAuthStateChanged } = await import(
        'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js'
    );

    onAuthStateChanged(window.auth, function(user) {
        const adminContent = document.getElementById('admin-content');
        const accessDenied = document.getElementById('access-denied');

        if (user && user.email === ADMIN_EMAIL) {
            // Доступ разрешён
            console.log('✅ Доступ к админ-панели разрешён');
            adminContent.style.display = 'block';
            accessDenied.style.display = 'none';
            document.getElementById('admin-email').textContent = user.email;

            // Загружаем данные
            loadStats();
            loadAdminGames();
        } else {
            // Доступ запрещён
            console.log('⛔ Доступ запрещён');
            adminContent.style.display = 'none';
            accessDenied.style.display = 'block';
        }
    });

    // Кнопка выхода
    const logoutBtn = document.getElementById('admin-logout');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async function() {
            const { signOut } = await import(
                'https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js'
            );
            await signOut(window.auth);
            window.location.href = 'index.html';
        });
    }
}

// =============================================
// СТАТИСТИКА
// =============================================

async function loadStats() {
    try {
        const { collection, getDocs } = await import(
            'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
        );

        const gamesSnapshot = await getDocs(collection(window.db, 'games'));
        const gamesCount = gamesSnapshot.size;

        let totalRating = 0;
        gamesSnapshot.forEach(function(doc) {
            totalRating += parseFloat(doc.data().rating) || 0;
        });
        const avgRating = gamesCount > 0 ? (totalRating / gamesCount).toFixed(1) : 0;

        const scoresSnapshot = await getDocs(collection(window.db, 'scores'));

        document.getElementById('stat-games').textContent = gamesCount;
        document.getElementById('stat-scores').textContent = scoresSnapshot.size;
        document.getElementById('stat-avg').textContent = avgRating;

        console.log('✅ Статистика загружена');
    } catch (error) {
        console.error('❌ Ошибка статистики:', error);
    }
}
// =============================================
// ТАБЛИЦА ИГР
// =============================================

async function loadAdminGames() {
    const tbody = document.getElementById('admin-games-body');
    tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">Загрузка...</td></tr>';

    try {
        const { collection, getDocs } = await import(
            'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
        );

        const querySnapshot = await getDocs(collection(window.db, 'games'));
        tbody.innerHTML = '';

        if (querySnapshot.size === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">Нет игр</td></tr>';
            return;
        }

        querySnapshot.forEach(function(doc) {
            const game = doc.data();
            const tr = document.createElement('tr');

            tr.innerHTML = `
                <td><code>${doc.id.substring(0, 8)}...</code></td>
                <td>${game.title || '—'}</td>
                <td>${game.genre || '—'}</td>
                <td>${game.rating ?? '—'}</td>
                <td>
                    <div class="admin-actions-cell">
                        <button class="mini-btn edit" data-id="${doc.id}">✏️</button>
                        <button class="mini-btn delete" data-id="${doc.id}">🗑️</button>
                    </div>
                </td>
            `;

            tbody.appendChild(tr);
        });

        attachAdminHandlers();
        console.log('✅ Загружено игр:', querySnapshot.size);

    } catch (error) {
        console.error('❌ Ошибка:', error);
        tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: red;">Ошибка: ${error.message}</td></tr>`;
    }
}

// ======================================================
// ОБРАБОТЧИКИ (Удаление и Редактирование)
// ======================================================

function attachAdminHandlers() {
    // Удаление
    document.querySelectorAll('.mini-btn.delete').forEach(function(btn) {
        btn.addEventListener('click', async function() {
            const id = btn.getAttribute('data-id');

            if (!confirm('Удалить эту игру?')) return;

            try {
                const { doc, deleteDoc } = await import(
                    'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
                );
                await deleteDoc(doc(window.db, 'games', id));
                console.log('✅ Игра удалена');
                loadAdminGames();
                loadStats();
            } catch (error) {
                console.error('❌ Ошибка:', error);
                alert('Ошибка: ' + error.message);
            }
        });
    });

    // Редактирование (через prompt)
    document.querySelectorAll('.mini-btn.edit').forEach(function(btn) {
        btn.addEventListener('click', async function() {
            const id = btn.getAttribute('data-id');
            const row = btn.closest('tr');
            const currentTitle = row.cells[1].textContent;

            const newTitle = prompt('Новое название:', currentTitle);
            if (newTitle === null) return;

            try {
                const { doc, updateDoc } = await import(
                    'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
                );
                await updateDoc(doc(window.db, 'games', id), {
                    title: newTitle.trim()
                });
                console.log('✅ Игра обновлена');
                loadAdminGames();
            } catch (error) {
                console.error('❌ Ошибка:', error);
                alert('Ошибка: ' + error.message);
            }
        });
    });
}
// ============================================================
// ЭКСПОРТ В CSV (САМОСТОЯТЕЛЬНАЯ РАБОТА)
// ============================================================

document.addEventListener('DOMContentLoaded', function() {
    const exportBtn = document.getElementById('export-csv');
    if (exportBtn) {
        exportBtn.addEventListener('click', exportToCSV);
    }

    const refreshBtn = document.getElementById('refresh-btn');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', function() {
            loadAdminGames();
            loadStats();
        });
    }
});

async function exportToCSV() {
    try {
        const { collection, getDocs } = await import(
            'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
        );

        const querySnapshot = await getDocs(collection(window.db, 'games'));

        // Формируем CSV
        let csv = 'ID,Название,Жанр,Рейтинг,Картинка\n';

        querySnapshot.forEach(function(doc) {
            const game = doc.data();
            csv += `"${doc.id}","${game.title || ''}","${game.genre || ''}","${game.rating ?? ''}","${game.imageUrl || ''}"\n`;
        });

        // Скачиваем файл
        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' }); // \uFEFF нужен для правильной кодировки в Excel
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'games_' + new Date().toISOString().slice(0, 10) + '.csv';
        link.click();

        console.log('✅ Экспорт завершён');

    } catch (error) {
        console.error('❌ Ошибка экспорта:', error);
        alert('Ошибка: ' + error.message);
    }
}
document.addEventListener('DOMContentLoaded', function() {
    const addForm = document.getElementById('add-game-form');
    if (addForm) {
        addForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const title = document.getElementById('game-title').value.trim();
            const genre = document.getElementById('game-genre').value.trim();
            const rating = parseFloat(document.getElementById('game-rating').value);

            try {
                const { collection, addDoc } = await import(
                    'https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'
                );
                await addDoc(collection(window.db, 'games'), { title, genre, rating });
                alert('Игра добавлена!');
                addForm.reset();
                loadAdminGames(); // Обновляем таблицу
                loadStats();      // Обновляем статистику
            } catch (error) {
                console.error('Ошибка добавления:', error);
                alert('Ошибка: ' + error.message);
            }
        });
    }
});