fetch('/api/tours')
  .then(res => res.json())
  .then(tours => {
    const container = document.getElementById('tours');

    tours.forEach(tour => {
      const div = document.createElement('div');
      div.innerHTML = `
        <h3>${tour.name}</h3>
        <p>${tour.description}</p>
        <strong>$${tour.price}</strong>
        <hr>
      `;
      container.appendChild(div);
    });
  });
