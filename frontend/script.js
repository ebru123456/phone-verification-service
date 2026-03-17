const form = document.getElementById('phoneForm');
const resultDiv = document.getElementById('result');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  
    const data = {
        name: document.getElementById('name').value.trim(),
        email: document.getElementById('email').value.trim(),
        phone: String(document.getElementById('phone').value).trim()
    };


  try {
    const res = await fetch('http://localhost:3000/api/registration', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    const json = await res.json();
    resultDiv.innerText = json.message;
  } catch (err) {
    resultDiv.innerText = 'Sunucuya bağlanırken hata oluştu.';
    console.error(err);
  }
});
