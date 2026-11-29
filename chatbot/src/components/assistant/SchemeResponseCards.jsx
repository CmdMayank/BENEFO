import { DATA_SOURCE_FLAGS } from '../../services/apiClient';

function SourceBadge({ dataSource, isVerified }) {
  const isMock = dataSource === DATA_SOURCE_FLAGS.MOCK || !isVerified;
  return (
    <span
      className={`ss-data-badge ${
        isMock ? 'ss-data-badge--mock' : 'ss-data-badge--verified'
      }`}
    >
      {isMock ? 'Demo Mock Data (Unverified)' : 'Verified Backend Data'}
    </span>
  );
}

/**
 * Compact, citizen-friendly cards rendered inside assistant message bubbles
 * for Scheme Search results, Scheme Details, Eligibility Assessments, and Documents.
 */
export function SchemeResponseCards({ structuredData, onActionPrompt, disabled = false }) {
  if (!structuredData || !structuredData.type) {
    return null;
  }

  const { type, dataSource, isVerified } = structuredData;

  if (type === 'scheme_list' && Array.isArray(structuredData.items)) {
    return (
      <div className="ss-structured">
        <SourceBadge dataSource={dataSource} isVerified={isVerified} />
        <div className="ss-scheme-list">
          {structuredData.items.map((scheme) => (
            <article key={scheme.id} className="ss-scheme-card">
              <div className="ss-scheme-card__head">
                <h4 className="ss-scheme-card__title">{scheme.name}</h4>
                {(scheme.governmentLevel || scheme.state) && (
                  <span className="ss-scheme-card__meta">
                    {[scheme.governmentLevel, scheme.state]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                )}
              </div>

              {scheme.description && (
                <p className="ss-scheme-card__desc">{scheme.description}</p>
              )}

              {scheme.benefits && (
                <p className="ss-scheme-card__field">
                  <strong>Benefits:</strong> {scheme.benefits}
                </p>
              )}

              {scheme.eligibilitySummary && (
                <p className="ss-scheme-card__field">
                  <strong>Eligibility:</strong> {scheme.eligibilitySummary}
                </p>
              )}

              {scheme.source && (
                <p className="ss-scheme-card__source">Source: {scheme.source}</p>
              )}

              <div className="ss-scheme-card__actions">
                <button
                  type="button"
                  className="ss-card-btn"
                  disabled={disabled}
                  onClick={() => onActionPrompt?.(`View details for ${scheme.id}`)}
                >
                  View details
                </button>
                <button
                  type="button"
                  className="ss-card-btn ss-card-btn--primary"
                  disabled={disabled}
                  onClick={() =>
                    onActionPrompt?.(`Check eligibility for ${scheme.id}`)
                  }
                >
                  Check eligibility
                </button>
                <button
                  type="button"
                  className="ss-card-btn"
                  disabled={disabled}
                  onClick={() =>
                    onActionPrompt?.(`Required documents for ${scheme.id}`)
                  }
                >
                  Documents
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    );
  }

  if (type === 'scheme_details' && structuredData.scheme) {
    const { scheme } = structuredData;
    return (
      <div className="ss-structured">
        <SourceBadge dataSource={dataSource} isVerified={isVerified} />
        <article className="ss-scheme-card">
          <h4 className="ss-scheme-card__title">{scheme.name}</h4>
          <p className="ss-scheme-card__field">
            <strong>Level / State:</strong>{' '}
            {[scheme.governmentLevel, scheme.state].filter(Boolean).join(' · ') ||
              'Not specified'}
          </p>
          <p className="ss-scheme-card__field">
            <strong>Department:</strong> {scheme.department ?? 'Not specified'}
          </p>
          <p className="ss-scheme-card__field">
            <strong>Benefits:</strong> {scheme.benefits ?? 'Not specified'}
          </p>
          <p className="ss-scheme-card__field">
            <strong>Eligibility:</strong>{' '}
            {scheme.eligibilityConditions ?? 'Not specified'}
          </p>
          <p className="ss-scheme-card__field">
            <strong>Application:</strong>{' '}
            {scheme.applicationProcess ?? 'Not specified'}
          </p>
          {scheme.officialWebsite && (
            <p className="ss-scheme-card__field">
              <strong>Official Website:</strong> {scheme.officialWebsite}
            </p>
          )}
          <p className="ss-scheme-card__source">
            Source: {scheme.source ?? 'Not specified'}
            {scheme.lastVerified ? ` · Verified: ${scheme.lastVerified}` : ''}
          </p>

          <div className="ss-scheme-card__actions">
            <button
              type="button"
              className="ss-card-btn ss-card-btn--primary"
              disabled={disabled}
              onClick={() => onActionPrompt?.(`Check eligibility for ${scheme.id}`)}
            >
              Check eligibility
            </button>
            <button
              type="button"
              className="ss-card-btn"
              disabled={disabled}
              onClick={() =>
                onActionPrompt?.(`Required documents for ${scheme.id}`)
              }
            >
              Required documents
            </button>
          </div>
        </article>
      </div>
    );
  }

  if (type === 'eligibility_result' && structuredData.assessment) {
    const { assessment, schemeName } = structuredData;
    return (
      <div className="ss-structured">
        <SourceBadge
          dataSource={dataSource}
          isVerified={Boolean(assessment.isOfficial)}
        />
        <article className="ss-scheme-card">
          <div className="ss-scheme-card__head">
            <h4 className="ss-scheme-card__title">
              {schemeName || assessment.schemeId}
            </h4>
            <span className="ss-elig-status">{assessment.status}</span>
          </div>

          {assessment.matchedCriteria.length > 0 && (
            <div className="ss-scheme-card__list-block">
              <strong>Matched criteria:</strong>
              <ul>
                {assessment.matchedCriteria.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {assessment.unmatchedCriteria.length > 0 && (
            <div className="ss-scheme-card__list-block">
              <strong>Unmet criteria:</strong>
              <ul>
                {assessment.unmatchedCriteria.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {assessment.missingInformation.length > 0 && (
            <p className="ss-scheme-card__field">
              <strong>Missing information:</strong>{' '}
              {assessment.missingInformation.join(', ')}
            </p>
          )}

          <p className="ss-scheme-card__source">
            Source: {assessment.source ?? 'Unverified'}
            {assessment.lastVerified
              ? ` · Verified: ${assessment.lastVerified}`
              : ''}
          </p>
        </article>
      </div>
    );
  }

  if (type === 'document_checklist' && structuredData.checklist) {
    const { checklist, schemeName } = structuredData;
    return (
      <div className="ss-structured">
        <SourceBadge dataSource={dataSource} isVerified={isVerified} />
        <article className="ss-scheme-card">
          <h4 className="ss-scheme-card__title">
            Documents · {schemeName || checklist.schemeId}
          </h4>

          {!checklist.hasDocumentData ? (
            <p className="ss-scheme-card__desc">
              Document checklist information is currently unavailable for this scheme.
            </p>
          ) : (
            <ul className="ss-doc-list">
              {checklist.documents.map((doc) => (
                <li key={doc.id} className="ss-doc-item">
                  <div className="ss-doc-item__head">
                    <strong>{doc.name}</strong>
                    <span
                      className={`ss-doc-tag ${
                        doc.mandatory ? 'ss-doc-tag--mandatory' : 'ss-doc-tag--optional'
                      }`}
                    >
                      {doc.mandatory ? 'Mandatory' : 'Optional'}
                    </span>
                  </div>
                  {doc.description && (
                    <p className="ss-doc-item__desc">{doc.description}</p>
                  )}
                  {doc.acceptedFormats.length > 0 && (
                    <p className="ss-doc-item__formats">
                      Formats: {doc.acceptedFormats.join(', ')}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}

          {checklist.lastVerified && (
            <p className="ss-scheme-card__source">
              Verified: {checklist.lastVerified}
            </p>
          )}
        </article>
      </div>
    );
  }

  return null;
}
